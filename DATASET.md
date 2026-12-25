# Data

Everything the app knows comes from the sources below. Raw training photos stay in `ml/data` and are not in the repository.

## Training photos: PlasticWaste-DB

| | |
|---|---|
| Source | Mendeley Data, DOI [10.17632/tvfx5dspf3.1](https://doi.org/10.17632/tvfx5dspf3.1) |
| Authors | Suprove Chandra Sarkar, Jannatul Jeor Bushra, MD Siyam Hossain |
| Licence | CC BY 4.0 |
| Used | 2,227 photos with one of six plastic types as the label (the folder name) |

`ml/download.py` checks every file against the SHA-256 that Mendeley publishes and records it in `ml/data_manifest.json`. `ml/prepare.py` refuses to run if a photo is missing from that list or differs.

Near-copies were found with a 64-bit difference hash (at most 6 bits apart): 48 pairs, 7 of them across two labels. A group of near-copies always stays in one split.

| Split | PET | HDPE | PVC | LDPE | PP | PS | Total |
|---|---|---|---|---|---|---|---|
| Train | 349 | 224 | 118 | 308 | 229 | 328 | 1,556 |
| Validation | 75 | 48 | 25 | 66 | 49 | 72 | 335 |
| Test | 75 | 49 | 25 | 66 | 49 | 72 | 336 |

Known limits: one source, so backgrounds and items look alike in training and test; no photos of type 7 (Other); the labels were not checked by us. Another public set (aytvill/plastic-recycling-codes) was not used because the origin of its photos is unclear.

`e2e/bottle.jpg`, used by the browser test of a scan, is `PET/images/PET000.jpg` from this set, resized to 256 px (CC BY 4.0, same authors).

## Photos for the outside check

24 Wikimedia Commons photos whose title or category names the plastic, listed in `scripts/check_outside.ts`. They are downloaded when the script runs and are not redistributed here.

## Feedback from the app

When someone confirms or corrects a scan, the app stores the photo's image features (768 numbers, not the photo), the suggestion and the chosen type in the browser. The Your data page exports this as JSON, and `ml/train.py --feedback file.json` adds it to the training split only. Type 7 answers are stored but cannot be used, because the scanner has no such class.

## Plastic waste figures on the globe

Built by `ml/build_geo.py` into `public/data/plastic-geo.json`, with the SHA-256 of each download.

| Data | Source | Licence |
|---|---|---|
| Waste by region, fate and plastic type, up to 2019 | OECD Global Plastics Outlook, OECD Data Explorer | CC BY 4.0 |
| Plastic waste per person, 2010 | Jambeck et al. (2015), via Our World in Data | CC BY 4.0 |
| Mismanaged waste per person, 2019 | Meijer et al. (2021), via Our World in Data | CC BY 4.0 |
| Country outlines | Natural Earth 1:110m | Public domain |

The charts are for an OECD region, not a single country, unless the country is its own region (United States, Canada, China, India). The list of which country belongs to which region is ours, based on the region names.

## Footprint and carbon figures

| Factor | Value | Source |
|---|---|---|
| 500 ml PET bottle | 9.25 g | International Bottled Water Association (2015) |
| Thin carrier bag | 8.12 g | Environment Agency, UK (2011) |
| Takeaway tub | 31.5 g | UNEP / Life Cycle Initiative (2020), one study |
| EU plastic packaging waste per person | 35.93 kg a year | Eurostat, 2024 (value estimated by Eurostat) |
| Carbon per kg of plastic | by type | US EPA WARM v16 |

Monthly footprint in kg = (bottles x 9.25 + bags x 8.12 + tubs x 31.5) x 52 / 12 / 1000. "CO₂ saved" per scan = item weight x the WARM saving from recycling instead of landfill; it is 0 where there is no published figure (PVC, LDPE, PS, Other).

## Written content

Rules, facts, insights, reuse guides and material notes are in `data/`, with their sources in `data/sources.ts`. Some pages could not be opened while writing (the India press release, the ASTM standard and some UNEP pages), so the India and EU rule details, the advice on caps and parts of the material notes come from general knowledge and should be checked before being relied on.

## Media

| File | Source | Licence |
|---|---|---|
| `public/img/earth-night.webp`, `night-sky.webp` | three-globe example images (NASA imagery), converted to WebP (sky lossless, earth quality 75) | MIT package |
| `public/video/hero-8061320.mp4` | Pexels video 8061320 | Pexels License |
| Inter font | @fontsource/inter | OFL 1.1 |

## Pretrained models shipped in `public/models/`

| Folder | Source | Licence | Used for |
|---|---|---|---|
| `dinov2-small/` | `onnx-community/dinov2-small` (Meta DINOv2), 8-bit ONNX | Apache-2.0 | Scanner image features |
| `minilm/` | `Xenova/all-MiniLM-L6-v2`, 8-bit ONNX | Apache-2.0 | Chat note matching |
| `whisper-tiny/` | `onnx-community/whisper-tiny` (OpenAI Whisper tiny, revision `ff41770`), 8-bit ONNX | Apache-2.0 | Voice input in the chat |
