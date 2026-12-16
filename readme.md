# PLASTIVIZE

Take a photo of a plastic item, find out what it is probably made of, learn how to recycle or reuse it, and earn Eco-Points. PLASTIVIZE runs in your browser. It needs no account, no keys and no server, and your photos stay on your device.

![Home screen](docs/screenshots/home.webp)

## What you can do

- **Scan plastic.** Get the likely type, then confirm it with the number in the recycling triangle. If the scanner isn't sure, it asks you.
- **Reuse it.** Ideas and step-by-step guides for each plastic type.
- **Recycling guide.** Rules for each type, with notes for some countries.
- **Footprint calculator.** A monthly estimate from your bottles, bags and tubs.
- **Globe.** Published plastic waste figures for the place you pick.
- **Chat.** Type or speak a question about plastic and recycling.
- **Eco-Points, badges and marketplace.** Saved in your browser. The leaderboard players, the bottle drive and the marketplace items are examples.

| Calculator | Globe |
|---|---|
| ![Calculator](docs/screenshots/calculator.webp) | ![Globe](docs/screenshots/globe.webp) |

| When the scanner isn't sure | Recycling guide on a phone |
|---|---|
| ![Picker](docs/screenshots/phone-scan-unsure.webp) | ![Guide](docs/screenshots/phone-guide.webp) |

## How it works

![Architecture](docs/architecture.svg)

| Part | How it works | Code |
|---|---|---|
| Scanner | DINOv2-small and a small classifier trained on open photos | `services/classifier.ts` |
| Reuse, rules, facts, insights, materials | Written notes with sources | `services/content.ts`, `data/` |
| Calculator | A formula with published item weights | `services/footprint.ts` |
| Globe | OECD and Our World in Data figures bundled with the app | `services/geo.ts` |
| Chat | Finds the closest written note, or says it isn't sure | `services/chat.ts` |
| Your data | Points in localStorage, scan feedback in IndexedDB | `contexts/`, `services/db.ts` |

## How accurate is it?

| | Result |
|---|---|
| Scanner, 336 test photos from the training source | 90.5% right, macro-F1 0.911 |
| Scanner, 24 unrelated photos | **12 of 24 right** |
| Chat, 32 new questions | 68.8% right, 87.5% in the first three |
| Chat, 10 off-topic questions | 8 refused |

Treat a scan as a first guess, especially for bags, tubs and unusual items. Details are in the [scanner card](MODEL_CARD_RESIN.md), the [chat card](MODEL_CARD_CHAT.md) and [DATASET.md](DATASET.md).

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

You need [Bun](https://bun.sh) and Node 20 or newer.

```bash
git clone https://github.com/nikshith-nooka/Plastivize-AI.git
cd Plastivize-AI
bun install
bun run dev      # http://localhost:3000
```

```bash
bun run test     # tests
bun run lint     # type check
bun run build    # site in dist/
```

## Retrain the scanner

```bash
python3 -m venv ml/.venv && ml/.venv/bin/pip install -r ml/requirements.txt
ml/.venv/bin/python ml/download.py        # photos, with checksums
ml/.venv/bin/python ml/prepare.py         # splits
bunx vite-node scripts/extract_features.ts
ml/.venv/bin/python ml/train.py           # add --feedback file.json to use answers from the app
bunx vite-node scripts/check_outside.ts   # unrelated photos
```

Other scripts: `ml/build_geo.py` (globe data), `scripts/build_note_vectors.ts` (run after editing `data/notes.ts`), `scripts/eval_chat.ts` (chat results).

## Limits

- A photo can't prove what an item is made of. The number on the item decides.
- The scanner knows six plastic types, not type 7.
- Recycling rules are general. It doesn't know your council's rules, recycling centres or collection days.
- Menus come in 12 languages, but guides, facts and chat answers are in English.
- Globe charts are mostly for a world region, and the newest figures are from 2019.
- Points and history stay in one browser. The password on the sign-in screen protects nothing.
- The contact form opens your email app. The contact details in the app are placeholders.

## Credits

Photos for training: PlasticWaste-DB by Suprove Chandra Sarkar, Jannatul Jeor Bushra and MD Siyam Hossain (CC BY 4.0). Plastic waste data: OECD Global Plastics Outlook and Our World in Data (CC BY 4.0), Natural Earth (public domain). Models: DINOv2 (Meta) and all-MiniLM-L6-v2 (sentence-transformers), both Apache-2.0. Place search: Open-Meteo. Globe images: three-globe, NASA imagery. Video: Pexels 8061320. All sources are in [DATASET.md](DATASET.md) and `data/sources.ts`.

## Team

- **Namburi Rishika**: Founder and Product Lead
- **Nooka Nikshith**: Lead AI Engineer and System Architect
