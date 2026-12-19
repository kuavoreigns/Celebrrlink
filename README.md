# Our Christmas Tree

A shared holiday guestbook. Guests open the same link, write a wish, and see it join the tree as a three-dimensional gift.

## Run locally

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. The development server serves the React app and the message API together; messages are stored in `data/messages.json`.

## Build and run

```sh
npm run build
npm start
```

`npm start` runs the standalone Node server. Set `PORT` to the port provided by your host. For durable storage on a host with a persistent disk, set `TREE_DATA_DIR` to that disk's mounted directory. The default JSON file is suitable for local development or a small, single-instance host, not multiple app replicas.

Run the focused API tests with:

```sh
npm test
```

## Vercel preparation

The project includes a Vercel serverless API at `/api/messages`. Vercel's filesystem is not used for production message storage; the Vercel function stores messages in an Upstash Redis list and applies a shared limit of 10 submissions per hour per IP. The IP is HMAC-hashed before it is sent to the rate limiter. The endpoint also checks request origin and size, requires JSON, and rejects a filled honeypot field.

To prepare a Vercel deployment:

1. Import the project into a Vercel account from a Git repository.
2. Add the Upstash Redis integration to the Vercel project. It provides `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Generate a unique secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and add it as the `RATE_LIMIT_SECRET` Vercel environment variable. Keep all secrets out of source control.
4. Deploy a preview and test it before promoting any deployment to production.

No Vercel project or public deployment has been created. This workspace is not connected to a Git repository, and the local JSON messages are not automatically copied to Redis. Moderation and account controls are still not included; anyone with the link can read messages, and the rate limit is the only submission throttle.

## Sharing and public use

The Share button uses the device share sheet when available, otherwise it copies the current page URL. Anyone visiting the same deployment sees the same message collection. The local Node server uses `data/messages.json`; the Vercel function uses the configured Upstash Redis store.

Messages are public to anyone with the link. This MVP has no accounts or moderation queue. The Vercel endpoint has basic anti-abuse controls, but the rate limit is not a substitute for moderation if the link is shared broadly.
