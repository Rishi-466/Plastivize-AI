// Photo -> plastic type, on the device.
// Features: DINOv2-small (public/models/dinov2-small, int8) -> [CLS token, mean of patch tokens] = 768 numbers.
// Head: multinomial logistic regression over the resin types, trained on those features by ml/train.py
// (public/models/resin-head.json). Below the head's confidence threshold (chosen on validation photos) the app
// asks the person to pick the type instead of stating one.
import type { PlasticClassification } from '../types';
import { carbonImpact, RESINS, resinLabel, type ResinCode } from '../data/resins';

export interface ResinHead { dim: number; labels: ResinCode[]; W: number[][]; b: number[]; threshold: number; version: string }

export interface ScanResult extends PlasticClassification {
  code: ResinCode;
  sure: boolean;                                   // top probability at or above the threshold
  candidates: { code: ResinCode; p: number }[];    // best first
  features: number[];
  modelVersion: string;
}

/** CLS token plus the mean of the patch tokens, from last_hidden_state [1, tokens, hidden]. */
export function pool(hidden: Float32Array | number[], tokens: number, size: number): number[] {
  const out = new Array(size * 2).fill(0);
  for (let j = 0; j < size; j++) out[j] = hidden[j];
  for (let t = 1; t < tokens; t++) for (let j = 0; j < size; j++) out[size + j] += hidden[t * size + j];
  for (let j = 0; j < size; j++) out[size + j] /= tokens - 1;
  return out;
}

export function softmax(head: ResinHead, x: number[]): number[] {
  const z = head.W.map((w, k) => w.reduce((acc, wj, j) => acc + wj * x[j], head.b[k]));
  const m = Math.max(...z);
  const e = z.map(v => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / s);
}

/** The scan result the screens show, for a resin type (from the model or chosen by the person). */
export function describe(code: ResinCode, confidenceScore: number): PlasticClassification {
  const r = RESINS[code];
  return { plasticType: resinLabel(code), recyclability: r.recyclability, decompositionTime: r.decompositionTime, carbonImpact: carbonImpact(code), confidenceScore };
}

export function classifyFeatures(head: ResinHead, features: number[]): ScanResult {
  const p = softmax(head, features);
  const candidates = head.labels.map((code, i) => ({ code, p: p[i] })).sort((a, b) => b.p - a.p);
  const top = candidates[0];
  return { ...describe(top.code, top.p), code: top.code, sure: top.p >= head.threshold, candidates, features, modelVersion: head.version };
}

let loaded: Promise<{ extract: (img: unknown) => Promise<number[]>; head: ResinHead }> | null = null;

function load() {
  loaded ??= (async () => {
    const { env } = await import('./runtime');
    const { AutoProcessor, AutoModel } = await import('@huggingface/transformers');
    const [processor, model, head] = await Promise.all([
      AutoProcessor.from_pretrained('dinov2-small'),
      AutoModel.from_pretrained('dinov2-small', { dtype: 'q8', device: 'wasm' }),
      fetch(`${env.localModelPath}resin-head.json`).then(r => { if (!r.ok) throw new Error(`resin-head.json ${r.status}`); return r.json() as Promise<ResinHead>; }),
    ]);
    const extract = async (img: unknown) => {
      const inputs = await processor(img);
      const { last_hidden_state: h } = await model(inputs);
      const [, tokens, size] = h.dims as number[];
      return pool(h.data as Float32Array, tokens, size);
    };
    return { extract, head };
  })();
  loaded.catch(() => { loaded = null; });
  return loaded;
}

/** The file itself is the problem, not the model (which can fail to load without a connection). */
export class UnreadablePhotoError extends Error {}

export async function scanPhoto(file: Blob): Promise<ScanResult> {
  const { RawImage } = await import('@huggingface/transformers');
  const image = await RawImage.fromBlob(file).catch(e => { throw new UnreadablePhotoError('not a readable photo', { cause: e }); });
  const { extract, head } = await load();
  return classifyFeatures(head, await extract(image));
}

/** Same call and shape as before: the plastic type of a photo, or null when the photo cannot be read. */
export async function classifyPlastic(imageFile: File, _languageCode?: string): Promise<PlasticClassification | null> {
  try {
    const { candidates: _c, features: _f, code: _k, sure: _s, modelVersion: _v, ...c } = await scanPhoto(imageFile);
    return c;
  } catch (e) {
    console.error('classifyPlastic:', e);
    return null;
  }
}
