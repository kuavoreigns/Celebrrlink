import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RequestError, REQUEST_BODY_LIMIT, validateMessagePayload } from './message-validation.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = resolve(process.env.TREE_DATA_DIR || join(projectRoot, 'data'));
const dataFile = join(dataDirectory, 'messages.json');
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const distDirectory = resolve(projectRoot, 'dist');
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

let messages = [];
let mutationQueue = Promise.resolve();

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(value));
}

async function initialiseStore() {
  await mkdir(dataDirectory, { recursive: true });

  try {
    const saved = await readFile(dataFile, 'utf8');
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('The saved message file must contain an array.');
    messages = parsed;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(dataFile, '[]\n', { encoding: 'utf8', flag: 'wx' });
    messages = [];
  }
}

async function persistMessages(nextMessages) {
  const temporaryFile = `${dataFile}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(nextMessages, null, 2)}\n`, 'utf8');
  await rename(temporaryFile, dataFile);
}

function saveMessage(entry) {
  const operation = mutationQueue.then(async () => {
    const nextMessages = [...messages, entry];
    await persistMessages(nextMessages);
    messages = nextMessages;
    return entry;
  });
  mutationQueue = operation.catch(() => {});
  return operation;
}

function readRequestBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let received = 0;

    request.on('data', (chunk) => {
      received += chunk.length;
      if (received > REQUEST_BODY_LIMIT) {
        rejectBody(new RequestError(413, 'That message is too large to send.'));
        request.resume();
        return;
      }
      chunks.push(chunk);
    });

    request.on('end', () => {
      try {
        resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        rejectBody(new RequestError(400, 'Please send a valid message.'));
      }
    });

    request.on('error', rejectBody);
  });
}

async function handleApi(request, response, pathname) {
  if (pathname === '/api/messages' && request.method === 'GET') {
    sendJson(response, 200, { messages });
    return;
  }

  if (pathname === '/api/messages' && request.method === 'POST') {
    const contentLength = Number(request.headers['content-length'] || 0);
    if (contentLength > REQUEST_BODY_LIMIT) {
      sendJson(response, 413, { error: 'That message is too large to send.' });
      return;
    }

    try {
      const { message, sender } = validateMessagePayload(await readRequestBody(request));

      const savedMessage = {
        id: randomUUID(),
        message,
        sender: sender.trim(),
        createdAt: new Date().toISOString(),
      };
      await saveMessage(savedMessage);
      sendJson(response, 201, { message: savedMessage });
    } catch (error) {
      if (error instanceof RequestError) {
        sendJson(response, error.status, { error: error.message });
        return;
      }
      console.error('Unable to save a Christmas tree message:', error);
      sendJson(response, 500, { error: 'Your gift could not be saved. Please try again.' });
    }
    return;
  }

  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'That tree service was not found.' });
    return;
  }

  sendJson(response, 404, { error: 'That tree service was not found.' });
}

async function serveProductionFile(request, response, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: 'The requested path is not valid.' });
    return;
  }

  const requestedFile = resolve(distDirectory, `.${decodedPath}`);
  const pathFromDist = relative(distDirectory, requestedFile);
  const staysInsideDist = pathFromDist !== '..' && !pathFromDist.startsWith(`..${sep}`) && !isAbsolute(pathFromDist);
  let fileToServe = staysInsideDist ? requestedFile : join(distDirectory, 'index.html');

  try {
    const fileInfo = await stat(fileToServe);
    if (!fileInfo.isFile()) fileToServe = join(distDirectory, 'index.html');
  } catch {
    fileToServe = join(distDirectory, 'index.html');
  }

  try {
    const contents = await readFile(fileToServe);
    const isIndex = fileToServe === join(distDirectory, 'index.html');
    response.writeHead(200, {
      'Content-Type': mimeTypes[extname(fileToServe)] || 'application/octet-stream',
      'Cache-Control': isIndex ? 'no-cache' : 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else response.end(contents);
  } catch (error) {
    console.error('Unable to serve the built Christmas tree app:', error);
    sendJson(response, 500, { error: 'The tree page could not be served.' });
  }
}

async function start() {
  await initialiseStore();
  const vite = production
    ? null
    : await (await import('vite')).createServer({
      configFile: resolve(projectRoot, 'vite.config.js'),
      root: projectRoot,
      appType: 'spa',
      server: { middlewareMode: true },
    });

  const server = createServer((request, response) => {
    let url;
    try {
      url = new URL(request.url || '/', 'http://localhost');
    } catch {
      sendJson(response, 400, { error: 'The requested path is not valid.' });
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      void handleApi(request, response, url.pathname);
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { error: 'This page does not accept that request.' });
      return;
    }

    if (vite) {
      vite.middlewares(request, response, (error) => {
        if (error) {
          console.error('Unable to serve the development app:', error);
          sendJson(response, 500, { error: 'The tree page could not be served.' });
        }
      });
      return;
    }

    void serveProductionFile(request, response, url.pathname);
  });

  const port = Number(process.env.PORT || 5173);
  const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
  server.listen(port, host, () => {
    console.log(`Christmas tree app listening on http://${host}:${port}`);
  });

  const close = async () => {
    server.close(async () => {
      if (vite) await vite.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
}

start().catch((error) => {
  console.error('Unable to start the Christmas tree app:', error);
  process.exitCode = 1;
});
