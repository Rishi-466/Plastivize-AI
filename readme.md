<p align="center"><img src="docs/banner.svg" alt="Plastivize: what is this plastic, and what can I do with it?" width="100%"></p>

<p align="center">
  <a href="https://github.com/nikshith-nooka/Plastivize-AI/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/nikshith-nooka/Plastivize-AI/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/nikshith-nooka/Plastivize-AI/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/nikshith-nooka/Plastivize-AI/actions/workflows/codeql.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-0B7285"></a>
  <a href="https://plastivize.rishikas.cv"><img alt="Live site" src="https://img.shields.io/badge/live-plastivize.rishikas.cv-0B7285"></a>
</p>

**Take a photo of a plastic item, see what it is probably made of, and learn how to recycle or reuse it, in your browser, with no sign-up and no server.**

Live: https://plastivize.rishikas.cv (originally published at https://plastivize.nikshith.cv). It is for people who want to sort plastic better at home, and for learning. Treat a scan as a first guess: on photos from outside its training set the scanner got **12 of 24** right.

| Scanning a bottle (desktop, light) | Home (desktop, dark) |
|---|---|
| ![Scan result for a plastic bottle: probably PET, 94% sure, with recycling notes](docs/screenshots/desktop-light-scan.webp) | ![Home screen in dark mode](docs/screenshots/desktop-dark-home.webp) |

| Chat (phone, light) | Recycling guide (phone, dark) | When the scanner isn't sure |
|---|---|---|
| ![Chat answering a question about yogurt pots](docs/screenshots/phone-light-chat.webp) | ![Recycling guide in dark mode](docs/screenshots/phone-dark-guide.webp) | ![The scanner asks which of two types it is](docs/screenshots/phone-scan-unsure.webp) |

## What it does

- **Names the plastic.** A small image model in your browser suggests one of six resin types; you confirm it with the number in the recycling triangle, or pick it yourself when the model isn't sure.
- **Says what to do with it.** Recycling rules per type (with notes for some countries), reuse ideas with step-by-step guides, and a chat that answers from written notes.
- **Keeps everything on your device.** Photos are never uploaded, there are no accounts, and after the first visit it works offline.

| Feature | What you get | Where it runs |
|---|---|---|
| Scanner (`/scan`) | Likely type, recyclability, breakdown time, CO₂ note; "Probably ..." until you check the number | Browser (trained model) |
| Recycling guide (`/guide`) | Rules for each type, with notes for some countries | Browser (written rules) |
| Reuse ideas | Step-by-step guides per type | Browser (written guides) |
| Footprint calculator (`/calculator`) | Monthly kg of plastic from your bottles, bags and tubs | Browser (formula) |
| Globe (`/globe`) | Published plastic waste figures for a place you pick | Browser (bundled OECD and Our World in Data figures); place search via Open-Meteo |
| Chat (`/chat`) | Answers about plastic, recycling and this app; typed or spoken | Browser (MiniLM picks a written note; Whisper tiny for voice) |
| Eco-Points, badges, rewards | 10 points per scan, for fun, worth nothing outside the app | Browser (localStorage) |
| Your data (`/your-data`) | See, download or delete everything the app keeps | Browser |

## How it works

```mermaid
flowchart LR
  subgraph CF[Cloudflare Worker plastivize-rishikas]
    W[worker.js: static files, security headers, 404 for unknown paths, joins files over 25 MiB]
  end
  subgraph B[Your browser]
    UI[React screens] --> SC[Scanner: DINOv2-small int8 + logistic head]
    UI --> CH[Chat: rules + MiniLM note matching]
    UI --> VO[Voice: Whisper tiny int8]
    UI --> GU[Guides, facts, calculator: data/]
    UI --> GL[Globe: bundled OECD / OWID data]
    SC --> ST[(localStorage: points, history<br/>IndexedDB: scan answers)]
    SW[Service worker: app shell and models cached]
  end
  W -- HTML, JS, models --> B
  GL -- typed place name only --> OM[Open-Meteo geocoding]
```

What happens when you scan a photo:

![Sequence of a scan: the photo is read in the browser, the app answers with a likely type or asks, you check the number on the item, and the answer is saved on the device](docs/scan-flow.svg)

The "CO₂ saved" figure is an estimate: what recycling one typical item saves compared with landfill, from US EPA factors. The app adds it when you scan; it cannot know whether you recycled the item.

### AI map

| Feature | Kind | What runs | Online / offline |
|---|---|---|---|
| Scanner | **Ours** (trained here) on a **pretrained** encoder | DINOv2-small features + logistic regression trained by `ml/train.py` (`public/models/resin-head.json`) | Offline after the first scan (23 MB, once) |
| Chat answers | **Pretrained** + **rules** | all-MiniLM-L6-v2 picks the closest written note (`data/notes.ts`); fixed rules for greetings, navigation, local questions, facts, rules and guides; TF-IDF if the model can't load | Offline |
| Voice input | **Pretrained** | Whisper tiny (8-bit ONNX) through transformers.js | Offline after first use (41 MB, once) |
| Read aloud | Browser | `speechSynthesis`; a clear message when no voice is installed | Depends on the device |
| Guides, facts, reuse ideas, materials | **Rules** | Written notes with sources (`data/`) | Offline |
| Calculator, globe | **Rules** / published data | Formula with published item weights; OECD and Our World in Data figures | Offline (place search needs the internet) |
| Gemini or any large language model | Not used | - | - |

Every result in the app is labelled with its source: trained model, written notes or rules, formula, or published data.

### Model card summary

| | Result | File |
|---|---|---|
| Scanner, 336 test photos from the training source | 90.5% right, macro-F1 0.911 | [`ml/reports/metrics.json`](ml/reports/metrics.json) |
| Baseline: colour histogram + logistic regression, same photos | 47.0% right, macro-F1 0.467 | [`ml/reports/metrics.json`](ml/reports/metrics.json) |
| Baseline: always the most common type, same photos | 22.3% right, macro-F1 0.061 | [`ml/reports/metrics.json`](ml/reports/metrics.json) |
| Scanner, 24 unrelated photos | **12 of 24 right** | [`ml/reports/outside.json`](ml/reports/outside.json) |
| Chat, 32 new questions | 68.8% right, 84.4% in the first three | [`ml/reports/chat.json`](ml/reports/chat.json) |
| Chat, 10 off-topic questions | 8 refused | [`ml/reports/chat.json`](ml/reports/chat.json) |
| Chat, 20 questions about the app / 10 written later | 20 of 20 / 6 of 10 right | [`ml/reports/help.json`](ml/reports/help.json) |

`tests/about.test.ts` checks that the app's About page and this table match the reports. The scanner's numbers were reproduced on 21 December 2026 by running `ml/train.py` again on the stored features (same accuracy, F1 and baselines). Full details: [scanner card](MODEL_CARD_RESIN.md), [chat card](MODEL_CARD_CHAT.md), [DATASET.md](DATASET.md).

## Tech stack

React 19, TypeScript, Vite 6, Tailwind CSS 3 (Ledger theme, IBM Plex), transformers.js (ONNX Runtime Web), Dexie (IndexedDB), Recharts, react-globe.gl, vite-plugin-pwa; Vitest and Playwright for tests; Python and scikit-learn for training; Cloudflare Workers for hosting.

```text
App.tsx, components/   Screens
services/, data/       Scanner, chat, voice, calculator, globe data and the written notes
contexts/, hooks/      Points, language, chat state
public/                Models, globe data, pictures, video
tests/, e2e/           Vitest unit tests, Playwright browser tests (axe, visual)
ml/, scripts/          Training and evaluation, run by hand
cloudflare/            Prepares and serves the site on Cloudflare, security headers
docs/                  Diagrams and screenshots
```

**Database:** only storage in the visitor's browser: localStorage for points and history, and one IndexedDB table, `scans`. **API:** none; the Worker answers `/api/*` with 404. Every screen has its own URL; unknown addresses such as `/admin` get a not-found page with status 404.

## Quick start

You need Node 22.12 or newer.

```bash
git clone https://github.com/nikshith-nooka/Plastivize-AI.git
cd Plastivize-AI
npm install
npm run dev      # http://localhost:3000 (this computer only; add -- --host for a phone)
```

**Environment variables:** none. No keys are needed. **Docker:** none; there is nothing to run but static files.

## Tests

```bash
npm test          # unit tests (Vitest)
npm run coverage  # unit tests with line coverage of services/, data/, lib/, cloudflare/
npm run lint      # type check
npm run build     # site in dist/
npm run e2e       # browser tests on the built site: Chrome desktop, Pixel 7, iPhone 15 (WebKit); no retries
npm run contrast  # Ledger colour check (python3)
npx vite-node scripts/eval_chat.ts   # chat results -> ml/reports/chat.json
npx vite-node scripts/eval_help.ts   # app-help questions -> ml/reports/help.json (with WRITE=1)
```

The unit tests cover the scanner's maths, feedback export, scan history, guest data and its deletion, chat answers with the real text model, app-help answers, calculator, globe data, written facts, colour contrast, security headers, routes against the Worker and sitemap, and that the About numbers match the reports. The browser tests open every address directly, check the 404 page, theme, offline notice, Your data, a real scan with the model, the globe without WebGL, axe on every screen in light and dark (0 serious or critical), and screenshots of five screens against committed baselines. GitHub Actions runs all of it on every push to `main`, plus Firefox in a second job, `npm audit` and a search for keys in the built files; JUnit results and coverage are uploaded as artifacts. CodeQL scans the code weekly and on every push.

## Security

- Content Security Policy with no inline scripts except one hashed theme script, `frame-ancestors 'none'`, HSTS, `nosniff`, Referrer-Policy, Permissions-Policy (camera and microphone for this site only) and CORP on every response (`cloudflare/headers.mjs`, tested in `tests/headers.test.ts`).
- Typed text is shown as text: chat replies are escaped before links are added; the contact form only builds a GitHub URL.
- Dependabot (weekly, grouped) and CodeQL are on. Report a vulnerability privately: see [SECURITY.md](SECURITY.md).

## Offline support

| Feature | Without internet |
|---|---|
| First visit (about 56 MB is stored for later) | Needed |
| First scan (another 23 MB) | Needed once, then works offline |
| First voice question (another 41 MB) | Needed once, then works offline |
| Searching for a place (Open-Meteo, no key) | Globe cities and country names still work |
| Links to sources and video searches | Needed |

Everything else works offline after the first visit, and the app shows a notice saying so when the connection drops. Place searches send the name you type to Open-Meteo; the app sends nothing else. To install it, use your browser's "Install app" or "Add to Home Screen".

## Deployment

The live site is a static site on Cloudflare Workers (`plastivize-rishikas`, at plastivize.rishikas.cv). `npm run deploy` builds and publishes it and records the commit in the deployment message (`npx wrangler@4 deployments list --name plastivize-rishikas`); pushing to GitHub does not deploy. Details: [cloudflare/README.md](cloudflare/README.md).

## Retrain the scanner

```bash
python3 -m venv ml/.venv && ml/.venv/bin/pip install -r ml/requirements.txt
ml/.venv/bin/python ml/download.py        # photos and models, with checksums
ml/.venv/bin/python ml/prepare.py         # splits
npx vite-node scripts/extract_features.ts
ml/.venv/bin/python ml/train.py           # add --feedback file.json to use answers from the app
npx vite-node scripts/check_outside.ts    # unrelated photos
```

On 20 December 2026 the whole scanner pipeline was run again from scratch (every file matched `ml/data_manifest.json`) and gave the same split, weights and results. Other scripts: `ml/build_geo.py` (globe data), `scripts/build_note_vectors.ts` (run after editing `data/notes.ts`).

## Limits

- A photo can't prove what an item is made of. The number on the item decides.
- The scanner knows six plastic types, not type 7, glass or metal.
- Recycling rules are general. It doesn't know your council's rules, recycling centres or collection days.
- Menus come in 12 languages, but guides, facts and chat answers are in English.
- Globe charts are mostly for a world region, and the newest figures are from 2019.
- Points and history stay in one browser; there is no sync between devices.
- The camera and microphone have not been tested on a real phone.

## Roadmap

- Training photos from more sources, mainly bags and tubs, where the scanner is weakest.
- A "not plastic" answer: today every photo gets a plastic type or a question.
- Guides and chat answers in the other menu languages.
- Test the camera and voice input on real phones.

## Credits

Photos for training: PlasticWaste-DB by Suprove Chandra Sarkar, Jannatul Jeor Bushra and MD Siyam Hossain (CC BY 4.0). Plastic waste data: OECD Global Plastics Outlook and Our World in Data (CC BY 4.0), Natural Earth (public domain). Models: DINOv2 (Meta), all-MiniLM-L6-v2 (sentence-transformers) and Whisper tiny (OpenAI), all Apache-2.0. Place search: Open-Meteo (CC BY 4.0, with GeoNames data; the free service is for non-commercial use). Globe images: three-globe, NASA imagery. Video: Pexels 8061320. All sources are in [DATASET.md](DATASET.md) and `data/sources.ts`.

## Team

- **Namburi Rishika**: Founder and Product Lead
- **Nooka Nikshith**: Lead AI Engineer and System Architect

## Citation and licence

If you use Plastivize, please cite it with [CITATION.cff](CITATION.cff). The code is under the [MIT licence](LICENSE); data and model licences are listed in [DATASET.md](DATASET.md).
