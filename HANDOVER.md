# Plastivize: handover for removing Gemini

Status on 16 December 2026: **done on `dev`**, apart from the key below, which only the owner can switch off. The app uses no Gemini and no keys. What was built is in [readme.md](readme.md), the results are in the model cards and the data is in [DATASET.md](DATASET.md).

## Security issue, still open

`services/youtubeService.ts` had a **YouTube Data API key written in the code**. The file is gone from `dev`, but the repo is public and the key is still in its git history, so it must be treated as leaked.

- [ ] In Google Cloud (console.cloud.google.com, APIs & Services, Credentials), **delete that key**, or at least restrict it to `https://plastivize.nikshith.cv/*` and the YouTube Data API v3. Nothing in the app uses it any more, so deleting is safest.
- [x] Code: the search call is replaced by a link to a YouTube search, with no key.
- [x] The `define` block that copied `GEMINI_API_KEY` / `API_KEY` into the website is removed from `vite.config.ts`.

## What replaced each Gemini function

| Function | Now | Compared with the plan |
|---|---|---|
| `classifyPlastic` | Small classifier on DINOv2 features, trained on open photos. Shown as "Probably", then the app asks for the number in the triangle | The "train a small model" option. 23 MB instead of 5 to 15 MB |
| `getReuseIdeas`, `getDIYTutorial` | `data/reuse.ts` | As planned, in TypeScript instead of JSON |
| `calculateFootprint` | Item weights in `services/footprint.ts` | Result is kg of plastic, as the screen shows, so no emission factor. Emission factors are used for the scan's carbon figures (`data/resins.ts`) |
| `getPlasticGeoAnalysis` | OECD regions plus Our World in Data per country | As planned, with OECD added for the charts |
| `geocodeLocation` | Open-Meteo, then a built-in list when offline | Instead of Nominatim: also free and keyless, and a browser cannot set the User-Agent Nominatim asks for |
| `getLatestInsights`, `getInsightDetails`, `getFunFact`, `getSustainableAlternatives`, `getRecyclingRules` | `data/facts.ts` | As planned. Titled "Insights & Tips", not "latest" |
| Chat (`hooks/useChat.ts`) | Closest written note, or "I'm not sure" | Uses a sentence model, with word matching as the fallback. Voice input and spoken replies are kept |

The functions are in `services/content.ts`, `classifier.ts`, `footprint.ts`, `geo.ts` and `chat.ts` instead of one `knowledgeService.ts`, with the same names and return types.

## Checks

- [x] Tests, type check and build pass from a clean `bun install --frozen-lockfile`.
- [x] `AIza` and `generativelanguage` do not appear in `dist/`.
- [x] Every screen opened at 1440 and 390 px; a scan and the globe tried offline.
- [ ] Try it on a real phone, with the camera and the microphone. Neither was tested.
- [ ] Replace the placeholder email, phone and address on the contact page.
- [ ] The scanner was right on only 12 of 24 unrelated photos. Photos from more sources, mainly bags and tubs, would help most.

## Deploying

The live site `plastivize.nikshith.cv` is on Netlify, team "nikshithnooka", whose free credits ran out for the cycle ending 19 December 2026; publishing resumes on 20 December (each publish costs 15 of the 300 monthly credits). Alternatively move it to Cloudflare like the main portfolio site. Its DNS record is in Cloudflare as a DNS-only CNAME to `nikshith-plastivize.netlify.app`.

The package manager is Bun (`bun.lock`): use `bun install` / `bun remove` so the lockfile stays in sync.
