# Publishing to Cloudflare

The live site is https://plastivize.nikshith.cv, a Cloudflare Workers static site named `nikshith-plastivize`.

```bash
bun install
npx wrangler@4 login     # once per computer, opens the browser
bun run deploy
```

`deploy` builds the app, prepares `.cloudflare/` and publishes it. Pushing to GitHub does not publish anything.
To look before publishing, run `bun run build`, `node cloudflare/prepare.mjs`, then `npx wrangler@4 dev --config .cloudflare/wrangler.json`.

| File | What it does |
|---|---|
| `prepare.mjs` | Copies `dist/`, splits files Cloudflare would refuse (over 25 MiB), writes the security and cache headers and the Wrangler settings |
| `worker.js` | Joins the split files again when a browser asks for one; answers a missing file with a 404 and any other address with the app. Everything else is a plain file |

**Domain:** the `plastivize` DNS record must be set to **Proxied** in Cloudflare; the site is attached to `plastivize.nikshith.cv/*`.

**Undo a bad release:** `npx wrangler@4 rollback --name nikshith-plastivize`.
