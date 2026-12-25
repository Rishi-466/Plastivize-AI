# Publishing to Cloudflare

The live site is https://plastivize.rishikas.cv, a Cloudflare Workers static site named `plastivize-rishikas`.
It needs no D1, KV, R2, Durable Objects or secrets: the only binding is the static assets (`ASSETS`). Nothing has to be created in Cloudflare
before the first deploy apart from the DNS record below. To publish a copy elsewhere, set `SITE_HOST` and `WORKER_NAME`
(for example `SITE_HOST=plastivize.example.com WORKER_NAME=plastivize-example npm run deploy`); the route, zone, sitemap and robots.txt follow.

```bash
npm install
npx wrangler@4 login     # once per computer, opens the browser
npm run deploy
```

`deploy` builds the app, prepares `.cloudflare/` and publishes it. Pushing to GitHub does not publish anything.
To look before publishing, run `npm run build`, `node cloudflare/prepare.mjs`, then `npx wrangler@4 dev --config .cloudflare/wrangler.json`.

| File | What it does |
|---|---|
| `prepare.mjs` | Copies `dist/`, splits files Cloudflare would refuse (over 25 MiB), writes the security and cache headers and the Wrangler settings |
| `worker.js` | Joins the split files again when a browser asks for one; answers a missing file and `/api/*` with a plain 404, the screens in `routes.js` with the app, and any other address with the app's not-found page and status 404 |
| `routes.js` | The list of screens (same as `services/pages.ts`; `tests/routes.test.ts` checks) |

**Domain:** the `rishikas.cv` zone must be on this Cloudflare account, with a **Proxied** DNS record named `plastivize` (for a Worker-only host,
an `AAAA` record to `100::` is enough). The site is attached to `plastivize.rishikas.cv/*`.

**Undo a bad release:** `npx wrangler@4 rollback --name plastivize-rishikas`.
