import 'fake-indexeddb/auto';
// Node builds of the same models and data files the browser uses, so tests exercise the real thing.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, pipeline } from '@huggingface/transformers';
import { setEmbedder } from '../services/textModel';
import { setGeoLoader } from '../services/geo';

env.allowRemoteModels = false;
env.localModelPath = resolve(__dirname, '../public/models') + '/';
const extractor = pipeline('feature-extraction', 'minilm', { dtype: 'q8' });
setEmbedder(async texts => (await (await extractor)(texts, { pooling: 'mean', normalize: true })).tolist() as number[][]);
setGeoLoader(async file => JSON.parse(readFileSync(resolve(__dirname, '../public/data', file), 'utf8')));

// No test may reach the internet: the geocoder falls back to bundled names when fetch fails.
globalThis.fetch = (async () => { throw new TypeError('network disabled in tests'); }) as typeof fetch;
