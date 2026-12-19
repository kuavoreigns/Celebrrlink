import { createHmac, randomUUID } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import {
  RequestError,
  REQUEST_BODY_LIMIT,
  validateMessagePayload,
} from '../server/message-validation.mjs';

const MESSAGE_LIST_KEY = 'christmas-tree:messages';
const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(status, value, headers = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

function hasSameOrigin(request, origin) {
  if (!origin) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function getClientIp(request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const ip = forwardedFor?.split(',')[0].trim() || request.headers.get('x-real-ip')?.trim();
  return ip || '';
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > REQUEST_BODY_LIMIT) {
    throw new RequestError(413, 'That message is too large to send.');
  }

  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, 'Please send a valid message.');

  const chunks = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > REQUEST_BODY_LIMIT) {
      await reader.cancel();
      throw new RequestError(413, 'That message is too large to send.');
    }
    chunks.push(value);
  }

  const body = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new RequestError(400, 'Please send a valid message.');
  }
}

function parseStoredMessage(value) {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

export function createMessagesHandler({ redis, rateLimiter, rateLimitSecret }) {
  if (!redis || !rateLimiter || !rateLimitSecret) {
    throw new Error('Redis, a rate limiter, and RATE_LIMIT_SECRET are required.');
  }

  return async function handleMessages(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/messages') {
      return jsonResponse(404, { error: 'That tree service was not found.' });
    }

    if (request.method === 'GET') {
      try {
        const stored = await redis.lrange(MESSAGE_LIST_KEY, 0, -1);
        const messages = stored.map(parseStoredMessage).reverse();
        return jsonResponse(200, { messages });
      } catch (error) {
        console.error('Unable to load public Christmas tree messages:', error);
        return jsonResponse(503, { error: 'Messages are temporarily unavailable. Please try again.' });
      }
    }

    if (request.method !== 'POST') {
      return jsonResponse(405, { error: 'This tree service does not accept that request.' }, { Allow: 'GET, POST' });
    }

    if (!hasSameOrigin(request, request.headers.get('origin'))) {
      return jsonResponse(403, { error: 'This request could not be accepted.' });
    }

    const contentType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      return jsonResponse(415, { error: 'Please send a valid message.' });
    }

    const ip = getClientIp(request);
    if (!ip) return jsonResponse(400, { error: 'Unable to verify the request source.' });
    const identifier = createHmac('sha256', rateLimitSecret).update(ip).digest('hex');
    let rateLimit;
    try {
      rateLimit = await rateLimiter.limit(identifier);
    } catch (error) {
      console.error('Unable to check Christmas tree submission rate limit:', error);
      return jsonResponse(503, { error: 'Messages are temporarily unavailable. Please try again.' });
    }
    if (!rateLimit.success) {
      const retryAfter = Number.isFinite(rateLimit.reset)
        ? Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))
        : 3_600;
      return jsonResponse(
        429,
        { error: 'Please wait before adding another wish.' },
        { 'Retry-After': String(retryAfter) },
      );
    }

    let payload;
    try {
      payload = await readJsonBody(request);
    } catch (error) {
      if (error instanceof RequestError) return jsonResponse(error.status, { error: error.message });
      console.error('Unable to read a Christmas tree message request:', error);
      return jsonResponse(400, { error: 'Please send a valid message.' });
    }

    let validated;
    try {
      validated = validateMessagePayload(payload);
    } catch (error) {
      if (error instanceof RequestError) return jsonResponse(error.status, { error: error.message });
      throw error;
    }

    const message = {
      id: randomUUID(),
      ...validated,
      createdAt: new Date().toISOString(),
    };
    try {
      await redis.lpush(MESSAGE_LIST_KEY, JSON.stringify(message));
      return jsonResponse(201, { message });
    } catch (error) {
      console.error('Unable to save a public Christmas tree message:', error);
      return jsonResponse(503, { error: 'Your gift could not be saved. Please try again.' });
    }
  };
}

let vercelHandler;

function getVercelHandler() {
  if (vercelHandler) return vercelHandler;

  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const rateLimitSecret = process.env.RATE_LIMIT_SECRET;
  if (!url || !token || !rateLimitSecret || rateLimitSecret.length < 32) {
    throw new Error('Configure Upstash Redis and a RATE_LIMIT_SECRET of at least 32 characters before serving messages.');
  }

  const redis = new Redis({ url, token });
  const rateLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, '1 h'),
    prefix: 'christmas-tree:submission-rate',
  });
  vercelHandler = createMessagesHandler({ redis, rateLimiter, rateLimitSecret });
  return vercelHandler;
}

export default {
  async fetch(request) {
    let handler;
    try {
      handler = getVercelHandler();
    } catch (error) {
      console.error('Unable to initialize the public Christmas tree service:', error);
      return jsonResponse(503, { error: 'Messages are not configured yet.' });
    }
    return handler(request);
  },
};
