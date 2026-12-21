# PLASTIVIZE

Take a photo of a plastic item, find out what it is probably made of, learn how to recycle or reuse it, and collect Eco-Points for fun. PLASTIVIZE runs in your browser. It needs no keys, no sign-up and no server of its own, and your photos stay on your device. The live site is https://plastivize.nikshith.cv.

It is for people who want to sort plastic better at home, and for learning. Treat a scan as a first guess: on photos from outside its training set, the scanner got **12 of 24** right.

![Home screen](docs/screenshots/home.webp)

## What you can do

- **Scan plastic.** Get the likely type, then confirm it with the number in the recycling triangle. If the scanner isn't sure, it asks you.
- **Reuse it.** Ideas and step-by-step guides for each plastic type.
- **Recycling guide.** Rules for each type, with notes for some countries.
- **Footprint calculator.** A monthly estimate from your bottles, bags and tubs.
- **Globe.** Published plastic waste figures for the place you pick.
- **Chat.** Type or speak a question about plastic and recycling.
- **Eco-Points, badges and rewards, for fun.** 10 points per scan, kept only in your browser and worth nothing outside the app. Rewards are pictures of upcycling ideas.
- **Your data.** See what the app keeps in this browser, download it, or delete all of it. There are no accounts.

| Calculator | Globe |
|---|---|
| ![Calculator](docs/screenshots/calculator.webp) | ![Globe](docs/screenshots/globe.webp) |

| When the scanner isn't sure | Recycling guide on a phone |
|---|---|
| ![Picker](docs/screenshots/phone-scan-unsure.webp) | ![Guide](docs/screenshots/phone-guide.webp) |

## Technology

React 19, TypeScript, Vite 6, Tailwind CSS 3 (Ledger theme, IBM Plex) and npm. transformers.js runs the two models in the browser. Recharts draws the charts, react-globe.gl the globe, Dexie wraps IndexedDB, and vite-plugin-pwa makes the app work offline. Vitest runs the unit tests and Playwright the browser tests. The scanner was trained in Python with scikit-learn.

## How it works

![Architecture: Cloudflare serves the files; the scanner, chat, notes and globe data run in the visitor's browser; only a typed place name goes to Open-Meteo](docs/architecture.svg)

| Part | How it works | Code |
|---|---|---|
| Scanner | DINOv2-small and a small classifier trained on open photos | `services/classifier.ts` |
| Reuse, rules, facts, insights, materials | Written notes with sources | `services/content.ts`, `data/` |
| Calculator | A formula with published item weights | `services/footprint.ts` |
| Globe | OECD and Our World in Data figures bundled with the app | `services/geo.ts` |
| Chat | Finds the closest written note, or says it isn't sure | `services/chat.ts` |
| Your data | Points in localStorage, scan feedback in IndexedDB | `contexts/`, `services/db.ts`, `components/YourData.tsx` |
| Addresses | One table of screens, titles and descriptions | `services/pages.ts`, `cloudflare/routes.js` |

Every result in the app is labelled with its source: trained model, written notes or rules, formula, or published data. No large language model is used.

What happens when you scan a photo:

![Sequence of a scan: the photo is read in the browser, the app answers with a likely type or asks, you check the number on the item, and the answer is saved on the device](docs/scan-flow.svg)

The "CO₂ saved" figure is an estimate. It is what recycling one typical item saves compared with landfill, from US EPA factors. The app adds it when you scan; it cannot know whether you recycled the item.

### Repository structure

```text
App.tsx, components/   Screens
services/, data/       Scanner, chat, calculator, globe data and the written notes
contexts/, hooks/      Points, language, chat state
public/                Models, globe data, pictures, video
tests/, e2e/           Vitest unit tests, Playwright browser tests
ml/, scripts/          Training and evaluation, run by hand
cloudflare/            Prepares and serves the site on Cloudflare
docs/                  Diagrams and screenshots
```

### Database and API

- **Database:** only storage in the visitor's browser: localStorage for points and history, and one IndexedDB table, `scans`. There are no migrations to run.
- **API:** none. The only outside call the app makes itself is the Open-Meteo place search. The Worker answers `/api/*` with 404.
- **Addresses:** every screen has its own URL (`/scan`, `/guide`, `/your-data`, ...). Unknown addresses such as `/admin` or `/login` get a not-found page with status 404.

## How accurate is it?

| | Result |
|---|---|
| Scanner, 336 test photos from the training source | 90.5% right, macro-F1 0.911 |
| Baseline: colour histogram + logistic regression, same photos | 47.0% right, macro-F1 0.467 |
| Baseline: always the most common type, same photos | 22.3% right, macro-F1 0.061 |
| Scanner, 24 unrelated photos | **12 of 24 right** |
| Chat, 32 new questions | 68.8% right, 84.4% in the first three |
| Chat, 10 off-topic questions | 8 refused |

All numbers are in `ml/reports/metrics.json` (with both baselines), `outside.json` and `chat.json`; `tests/about.test.ts` checks that the app's About page and this table match them. Treat a scan as a first guess, especially for bags, tubs and unusual items. Details are in the [scanner card](MODEL_CARD_RESIN.md), the [chat card](MODEL_CARD_CHAT.md) and [DATASET.md](DATASET.md).

## What needs the internet

| Feature | Without internet |
|---|---|
| First visit (about 56 MB is stored for later) | Needed |
| First scan (another 23 MB) | Needed once, then works offline |
| Searching for a place (Open-Meteo, no key) | Globe cities and country names still work |
| Voice input | Depends on your browser |
| Links to sources and video searches | Needed |

Everything else works offline after the first visit. Place searches send the name you type to Open-Meteo. The app sends nothing else, but voice input uses your browser's speech service.

## Run it

You need Node 22.12 or newer.

```bash
git clone https://github.com/nikshith-nooka/Plastivize-AI.git
cd Plastivize-AI
npm install
npm run dev      # http://localhost:3000
```

```bash
npm test         # unit tests, including colour contrast and route checks
npm run lint     # type check
npm run build    # site in dist/
npm run e2e      # browser tests on the built site (desktop and phone), no retries
npm run contrast # Ledger colour check (python3)
```

The dev server answers this computer only. To open it on your phone, use `npm run dev -- --host`.

**Environment variables:** none. **Docker:** none; there is nothing to run but static files.

### Testing

The unit tests check the scanner's maths, feedback export, scan history, guest data and its deletion, chat answers with the real text model, calculator, globe data, written facts, colour contrast, routes against the Worker and sitemap, and that the About numbers match the reports. The browser tests open every address directly, check the 404 page, theme, errors, Your data and a real scan with the model. GitHub Actions (`.github/workflows/ci.yml`) runs all of it, plus `npm audit` and a search for keys in the built files, on every push to `main`. The camera and microphone were not tested on a real phone.

### Deployment

The live site is a static site on Cloudflare Workers (`nikshith-plastivize`). `npm run deploy` builds and publishes it and records the commit in the deployment message (`npx wrangler@4 deployments list --name nikshith-plastivize`); pushing to GitHub does not. Details: [cloudflare/README.md](cloudflare/README.md).

## Retrain the scanner

```bash
python3 -m venv ml/.venv && ml/.venv/bin/pip install -r ml/requirements.txt
ml/.venv/bin/python ml/download.py        # photos, with checksums
ml/.venv/bin/python ml/prepare.py         # splits
npx vite-node scripts/extract_features.ts
ml/.venv/bin/python ml/train.py           # add --feedback file.json to use answers from the app
npx vite-node scripts/check_outside.ts    # unrelated photos
```

On 20 December 2026 the whole scanner pipeline was run again from scratch: download (every file matched `ml/data_manifest.json`), split, features and `ml/train.py`. It gave the same split, the same weights and the same test results (90.5%, macro-F1 0.911), and now also writes `ml/reports/metrics.json` with both baselines.

Other scripts: `ml/build_geo.py` (globe data), `scripts/build_note_vectors.ts` (run after editing `data/notes.ts`), `scripts/eval_chat.ts` (chat results).

## Limits

- A photo can't prove what an item is made of. The number on the item decides.
- The scanner knows six plastic types, not type 7.
- Recycling rules are general. It doesn't know your council's rules, recycling centres or collection days.
- Menus come in 12 languages, but guides, facts and chat answers are in English.
- Globe charts are mostly for a world region, and the newest figures are from 2019.
- Points and history stay in one browser; there is no sync between devices.
- The contact form opens a public GitHub issue; it needs a GitHub account.

## Future work

- Training photos from more sources, mainly bags and tubs, where the scanner is weakest.
- A "not plastic" answer: today every photo gets a plastic type or a question.
- Guides and chat answers in the other menu languages.

## Credits

Photos for training: PlasticWaste-DB by Suprove Chandra Sarkar, Jannatul Jeor Bushra and MD Siyam Hossain (CC BY 4.0). Plastic waste data: OECD Global Plastics Outlook and Our World in Data (CC BY 4.0), Natural Earth (public domain). Models: DINOv2 (Meta) and all-MiniLM-L6-v2 (sentence-transformers), both Apache-2.0. Place search: Open-Meteo (CC BY 4.0, with GeoNames data; the free service is for non-commercial use). Globe images: three-globe, NASA imagery. Video: Pexels 8061320. All sources are in [DATASET.md](DATASET.md) and `data/sources.ts`.

## Team

- **Namburi Rishika**: Founder and Product Lead
- **Nooka Nikshith**: Lead AI Engineer and System Architect
