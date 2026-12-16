// A small reality check on photos that do not come from the training dataset: Wikimedia Commons files whose title or
// category names the plastic. The list was fixed before any prediction was looked at. Too small for a real score;
// it shows how much the result drops on unfamiliar photos.
// Photos go to ml/data/outside/ (git-ignored); the result goes to ml/reports/outside.json.
// Usage: npx vite-node scripts/check_outside.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, AutoProcessor, AutoModel, RawImage } from '@huggingface/transformers';
import { classifyFeatures, pool } from '../services/classifier';

const LIST: [string, string][] = [
  ['PET', 'Bisleri PET water bottles with Telugu labels.jpg'], ['PET', 'Botella pet.JPG'], ['PET', 'Botella de plástico - PET.jpg'],
  ['PET', 'Bottles PET 75cl & 33cl.jpg'], ['PET', 'Bottle 4.jpg'], ['PET', 'Air mineral.jpg'], ['PET', 'Bilinska kyselka.jpg'],
  ['HDPE', '250ml HDPE pump plastic bottle.jpg'], ['HDPE', 'HDPE bottles and containers.png'], ['HDPE', 'Diverse Kanisterformen.png'],
  ['HDPE', 'Milk crate.jpg'], ['HDPE', 'Collecting maple sap in plastic bottles.jpg'],
  ['LDPE', 'A Ziploc bag made from LDPE.jpg'], ['LDPE', 'LDPE bottle.jpg'], ['LDPE', 'Facial wash gel bottle made of LDPE.jpg'],
  ['LDPE', 'Druckverschlussbeutel-aus-ldpe-wertpack-klassic-2-1030-1-23534117.jpg'],
  ['PP', 'Orange polyprop chairs.jpg'], ['PP', 'Yungsox Polypropylene 25kg bag 20160829.jpg'], ['PP', 'Ausstechformen.jpg'],
  ['PS', 'Foamcup.jpg'], ['PS', '98-73-A Styrofoam Coffee Cup, 8 oz, Crushed (5476583630).jpg'],
  ['PS', 'Physical weathering styrofoam cup Lake MIchigan.jpg'], ['PS', 'Aufbau Styrobox 01.jpg'], ['PS', 'Frigolit 2008.jpg'],
];

const root = resolve(import.meta.dirname, '..');
const dir = resolve(root, 'ml/data/outside');
mkdirSync(dir, { recursive: true });
env.allowRemoteModels = false;
env.localModelPath = resolve(root, 'public/models') + '/';
const head = JSON.parse(readFileSync(resolve(root, 'public/models/resin-head.json'), 'utf8'));
const processor = await AutoProcessor.from_pretrained('dinov2-small');
const model = await AutoModel.from_pretrained('dinov2-small', { dtype: 'q8' });

const rows = [];
for (const [label, title] of LIST) {
  const file = resolve(dir, title.replace(/[^\w.-]+/g, '_'));
  for (let i = 0; !existsSync(file) && i < 6; i++) {
    const res = await fetch(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(title)}?width=960`, { headers: { 'User-Agent': 'photo-check/1.0' } });
    if (res.ok) writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    await new Promise(r => setTimeout(r, res.ok ? 1500 : 10000));
  }
  if (!existsSync(file)) { console.log('could not download', title); continue; }
  const { last_hidden_state: h } = await model(await processor((await RawImage.read(file)).rgb()));
  const r = classifyFeatures(head, pool(h.data as Float32Array, h.dims[1], h.dims[2]));
  const ranked = r.candidates.map(c => c.code as string);
  rows.push({ title, label, predicted: r.code, score: Number(r.confidenceScore.toFixed(3)), sure: r.sure, right: r.code === label, in_top2: ranked.slice(0, 2).includes(label) });
}
const sure = rows.filter(r => r.sure);
const count = (xs: typeof rows, f: (r: (typeof rows)[number]) => boolean) => `${xs.filter(f).length}/${xs.length}`;
const summary = { photos: rows.length, right: count(rows, r => r.right), in_top2: count(rows, r => r.in_top2), sure: count(rows, r => r.sure), right_when_sure: count(sure, r => r.right) };
writeFileSync(resolve(root, 'ml/reports/outside.json'), JSON.stringify({ source: 'Wikimedia Commons, see titles', threshold: head.threshold, summary, rows }, null, 1) + '\n');
console.table(rows.map(({ title, ...r }) => ({ title: title.slice(0, 30), ...r })));
console.log(summary);
