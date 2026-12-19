import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMessagesHandler } from '../api/messages.mjs';

function createTestHandler({ allowed = true, stored = [] } = {}) {
  const rateLimitIdentifiers = [];
  const saved = [...stored];
  const redis = {
    async lrange() {
      return saved;
    },
    async lpush(_key, value) {
      saved.unshift(value);
    },
  };
  const rateLimiter = {
    async limit(identifier) {
      rateLimitIdentifiers.push(identifier);
      return { success: allowed, reset: Date.now() + 60_000 };
    },
  };
  const handler = createMessagesHandler({
    redis,
    rateLimiter,
    rateLimitSecret: 'test-secret',
  });
  return { handler, rateLimitIdentifiers, saved };
}

function makeRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const requestHeaders = new Headers(headers);
  if (body !== undefined) {
    if (!requestHeaders.has('content-type')) requestHeaders.set('content-type', 'application/json');
    if (!requestHeaders.has('origin')) requestHeaders.set('origin', 'https://tree.example');
    if (!requestHeaders.has('x-forwarded-for')) requestHeaders.set('x-forwarded-for', '203.0.113.12');
  }
  return new Request(`https://tree.example${path}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test('returns stored messages in chronological order', async () => {
  const entries = [
    JSON.stringify({ id: 'newer', message: 'Newer', sender: '', createdAt: '2026-12-19T00:00:00Z' }),
    JSON.stringify({ id: 'older', message: 'Older', sender: '', createdAt: '2026-12-18T00:00:00Z' }),
  ];
  const { handler } = createTestHandler({ stored: entries });

  const response = await handler(makeRequest('/api/messages'));
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(data.messages.map((message) => message.id), ['older', 'newer']);
});

test('saves valid messages and rate-limits using a hashed IP identifier', async () => {
  const { handler, rateLimitIdentifiers, saved } = createTestHandler();
  const response = await handler(makeRequest('/api/messages', {
    method: 'POST',
    body: { message: '  Merry Christmas  ', sender: '  Jamie  ', website: '' },
  }));
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.message.message, 'Merry Christmas');
  assert.equal(data.message.sender, 'Jamie');
  assert.equal(JSON.parse(saved[0]).id, data.message.id);
  assert.equal(rateLimitIdentifiers.length, 1);
  assert.notEqual(rateLimitIdentifiers[0], '203.0.113.12');
});

test('rejects a filled honeypot without saving the message', async () => {
  const { handler, saved } = createTestHandler();
  const response = await handler(makeRequest('/api/messages', {
    method: 'POST',
    body: { message: 'Holiday wish', website: 'https://spam.example' },
  }));

  assert.equal(response.status, 400);
  assert.equal(saved.length, 0);
});

test('returns a retry delay when the shared rate limit is exhausted', async () => {
  const { handler, saved } = createTestHandler({ allowed: false });
  const response = await handler(makeRequest('/api/messages', {
    method: 'POST',
    body: { message: 'Holiday wish' },
  }));
  const data = await response.json();

  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
  assert.match(data.error, /wait/i);
  assert.equal(saved.length, 0);
});

test('rejects oversized requests before parsing or saving', async () => {
  const { handler, saved } = createTestHandler();
  const response = await handler(makeRequest('/api/messages', {
    method: 'POST',
    body: { message: 'x'.repeat(9_000) },
  }));

  assert.equal(response.status, 413);
  assert.equal(saved.length, 0);
});

test('rejects cross-origin submissions before rate limiting', async () => {
  const { handler, rateLimitIdentifiers, saved } = createTestHandler();
  const response = await handler(makeRequest('/api/messages', {
    method: 'POST',
    body: { message: 'Holiday wish' },
    headers: { origin: 'https://attacker.example' },
  }));

  assert.equal(response.status, 403);
  assert.equal(rateLimitIdentifiers.length, 0);
  assert.equal(saved.length, 0);
});
