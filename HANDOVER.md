# Plastivize: handover for removing Gemini

Status on 16 December 2026: **not started**. The code is unchanged since October. This note says what is there, what has to change and how, so the work can be picked up on any machine. The other projects (PetGuide, MindBalance, GeoTrace, Fashion Fusion, Smart Snack, GeoSick) are already off Gemini; follow the same pattern here.

## Security issue, fix first

`services/youtubeService.ts` has a **YouTube Data API key written in the code** (`const YOUTUBE_API_KEY = 'AIza…'`). The repo is public, so the key has been visible since October.

1. In Google Cloud (console.cloud.google.com, APIs & Services, Credentials), **delete that key** or at least restrict it to `https://plastivize.nikshith.cv/*` and the YouTube Data API v3.
2. In the code, remove the key. Two options:
   - simplest, no key at all: replace the API call with a link that opens a YouTube search, `https://www.youtube.com/results?search_query=<idea> diy reuse craft`;
   - or read it from `import.meta.env.VITE_YOUTUBE_API_KEY` (set in Netlify), restricted as above.

Also: `vite.config.ts` copies `GEMINI_API_KEY` / `API_KEY` into the website code at build time (`define`). Remove that block once Gemini is gone, so no key can ever be built into the site.

## Where Gemini is used

`@google/genai` in `package.json`, model `gemini-3.8-flash`, in two files.

**`services/geminiService.ts`** (543 lines), 11 functions:

| Function | Used by | Replace with |
|---|---|---|
| `classifyPlastic(image)` | `Scanner.tsx` | On-device image model (see "Scanner" below), then ask the user to confirm the resin code (1 to 7) printed in the triangle |
| `getReuseIdeas(type)` | `Scanner.tsx` | Built-in list of ideas per resin code / item type (JSON in `data/`) |
| `getDIYTutorial(title)` | `common/DIYTutorialModal.tsx` | Built-in step lists, one per idea, written once and reviewed |
| `calculateFootprint(usage)` | `Calculator.tsx` | A formula: items × weight × emission factor per kg. Put the factors and their sources in `data/footprint.json` and label results as estimates |
| `getPlasticGeoAnalysis(lat, lng)` | `Globe.tsx` | Real country data, e.g. mismanaged plastic waste per person from Our World in Data (download the CSV once, commit it with its source and licence) |
| `geocodeLocation(query)` | `Globe.tsx` | OpenStreetMap Nominatim (free, no key, needs internet; send a proper User-Agent and respect its usage policy), or an offline list of countries and capitals |
| `getLatestInsights()` | `Landing.tsx` | Built-in articles in `data/insights.json` (dated, with sources), not "latest news" |
| `getInsightDetails(id)` | `common/InsightModal.tsx` | Same file |
| `getFunFact()` | `RecyclingGuide.tsx` | Built-in facts, each with a source |
| `getSustainableAlternatives(item)` | `MaterialDatabase.tsx` | Built-in table per item |
| `getRecyclingRules(type)` | `RecyclingGuide.tsx` | Built-in rules per resin code 1 to 7 |

**`hooks/useChat.ts`** (427 lines): `ai.chats.create` with function calling, used by `Chatbot.tsx` and `ChatbotWidget.tsx`, with voice input. Replace with search over the same built-in knowledge (keyword + synonyms ranking, the way PetGuide's vet assistant and the portfolio's "Ask me" work), answering only from that data and saying so when it has no answer. Keep the voice input (browser speech recognition).

## Scanner: the one open decision

Pick one when you start:

| Option | How | Trade-off |
|---|---|---|
| Ready-made vision model | CLIP zero-shot with `@huggingface/transformers` (as MindBalance, GeoTrace and Fashion Fusion use), labels like "a plastic water bottle", "a plastic bag", "a takeaway container" mapped to likely resin codes | No training; about 90 MB download on first scan, then cached offline |
| Train a small model | Fine-tune a small image classifier on an open plastic-waste photo dataset, export to ONNX, run with `onnxruntime-web` (as PetGuide does), report measured accuracy | 5 to 15 MB, but needs a good open dataset and training time |
| No camera AI | The user picks the item or resin code from a visual list | Smallest; loses the camera feature |

A photo alone cannot reliably tell resin types apart (PET and PP bottles can look the same), so whichever option is used, show the result as "probably" and ask the user to confirm the number in the triangle.

## Plan

1. Fix the YouTube key (above) and push. Small, do it first.
2. Create `data/` JSON files: recycling rules (codes 1 to 7), reuse ideas and DIY steps, alternatives, fun facts, insights, footprint factors. Every fact gets a source.
3. Rewrite `services/geminiService.ts` as `services/knowledgeService.ts` with the same function names and return types, reading those files, so the components barely change. Keep functions `async` so the UI's loading states still work.
4. Replace `useChat.ts` with retrieval over the same data.
5. Scanner: implement the chosen option.
6. Remove `@google/genai`, the `define` block in `vite.config.ts`, and any `GEMINI` text in the readme.
7. Check: `npm run build`, open every page, try a scan, a chat, the calculator and the globe offline; grep the built `dist/` for `AIza` and `generativelanguage` (both must be absent).
8. Update the readme like PetGuide's: what runs where, models and their accuracy, data sources, no keys needed.

## Deploying

The live site `plastivize.nikshith.cv` is on Netlify, team "nikshithnooka", whose free credits ran out for the cycle ending 19 December 2026; publishing resumes on 20 December (each publish costs 15 of the 300 monthly credits). Alternatively move it to Cloudflare like the main portfolio site. Its DNS record is in Cloudflare as a DNS-only CNAME to `nikshith-plastivize.netlify.app`.

The package manager is Bun (`bun.lock`): use `bun install` / `bun remove` so the lockfile stays in sync.
