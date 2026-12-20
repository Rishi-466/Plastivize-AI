# Plastivize audit, December 2026

Scope: the app at https://plastivize.nikshith.cv (Worker `nikshith-plastivize`), this repo on `main`.
Starting point: commit `9746e08`.

## Claims vs evidence (before)

| Claim (readme / UI) | Evidence found | Verdict |
|---|---|---|
| Scanner: DINOv2-small + small classifier trained on open photos | `services/classifier.ts` loads `public/models/dinov2-small` and `public/models/resin-head.json`, written by `ml/train.py` | True. The saved model **is** used by the app |
| 90.5% / macro-F1 0.911 on 336 test photos | `ml/reports/resin.json` | True, but no baseline to compare with |
| 12 of 24 on unrelated photos | `ml/reports/outside.json` | True |
| Chat "finds the closest written note" | `services/chat.ts` (MiniLM + TF-IDF fallback), `ml/reports/chat.json` | True; no LLM anywhere |
| "Sign in" | `AuthModal`: any name and password, nothing checked; per-name copies in localStorage | Fake. Removed |
| Profile: change password | Simulated with a timeout; nothing stored | Fake. Removed |
| Community: leaderboard, city-wide bottle drive | Hard-coded players and a fixed 4,500 / 10,000 | Fake (labelled "examples"). Removed |
| Marketplace items "by Creative Crafts" etc. | Invented makers | Now "Example idea, not a product"; page says points are for fun |
| Contact: email, phone, address | Placeholders (`support@plastivize.app`, 555 number) | Fake. Messages now open a public GitHub issue |
| About: "a community to share progress", "months developing" | No such feature | Replaced by "How Plastivize works" with numbers from the reports |

## AI path (UI to output)

1. `/scan` (`components/Scanner.tsx`) takes a photo or camera frame.
2. `scanPhoto` (`services/classifier.ts`): transformers.js runs DINOv2-small int8 ONNX **in the browser** (WASM, CPU), pools
   [CLS, mean patch] = 768 numbers.
3. `classifyFeatures`: softmax of the logistic-regression head in `resin-head.json`. Top probability below the threshold
   (0.51, chosen on validation) means the app asks the person instead of answering.
4. The result card shows "Probably <type>" and a **Source** line (trained model, or "you" after the person checks the number).
   Recyclability / breakdown / CO₂ come from `data/resins.ts` (written notes) and are labelled as such.

Other screens and their labelled source: chat = written notes picked by MiniLM (pretrained encoder) + fixed rules; guide,
reuse ideas, materials = written rules/notes; calculator = formula; globe = published OECD / OWID data. No LLM is used.

Model work this round: train.py was re-run on the re-downloaded, checksum-verified data and now also writes
`ml/reports/metrics.json` with two baselines on the same seeded split (majority class; logistic regression on colour
histograms). See the readme for the numbers.

## Routes

Before: one URL for everything (React state). After: `services/pages.ts` is the single table;
`cloudflare/routes.js` is the Worker's list; `public/sitemap.xml` lists the same paths; `tests/routes.test.ts` keeps them in
step. Unknown paths (`/admin`, `/login`, `/profile`, `/community`, anything else) get the app's not-found page with status
404; `/api/*` and missing files are plain 404s. Title and meta description per page.

## Accounts

Guest only, data in the browser. Cross-device sync is not needed: the only state is fun points, scan history and optional
scan answers, so D1 accounts were not added. Old demo sign-in data (`plastivize_userdata` and `plastivize_userdata:<name>`)
is merged into the guest record on first load. "Your data" (`/your-data`) shows counts, downloads and deletes everything.

## Security

- No secrets in code or in `dist/` (CI greps the built assets). The old YouTube key in git history is untouched, as instructed
  (see HANDOVER.md).
- No API of its own: the Worker only serves files. Input validated where it is taken: file type on the scanner, length and
  emptiness on the contact form (which only builds a GitHub URL), place search goes to Open-Meteo URL-encoded.
- CORS: the Worker sends no `Access-Control-Allow-Origin`, so no other origin can read responses.
- `npm audit --omit=dev`: 0 vulnerabilities. Python is not shipped (ml/ is offline only).

## Plan (done in this round)

1. Ledger theme, Plex fonts, light/dark/auto, contrast script + unit test, ErrorText everywhere.
2. URL routing, Worker 404s, sitemap/robots, titles.
3. Guest only + Your data + migration; remove fake community/password/contact; honest rewards.
4. Source labels on every result and on /about; metrics.json with baselines; About-numbers test.
5. npm + Playwright e2e (retries 0) in CI; deploy script stamps the commit.
