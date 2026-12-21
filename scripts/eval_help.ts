// Questions about the app itself (the help part of the chat), written before any help notes were added or tuned.
// Each is labelled with the note that should answer it; OFF should be turned away with "I'm not sure".
// Usage: npx vite-node scripts/eval_help.ts   (writes ml/reports/help.json)
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, pipeline } from '@huggingface/transformers';
import { setEmbedder } from '../services/textModel';
import { reply } from '../services/chat';
import { NOTES, NOT_SURE } from '../data/notes';
import { HELP_HELD, HELP_OFF, HELP_Q } from './help_questions';

env.allowRemoteModels = false;
env.localModelPath = resolve(import.meta.dirname, '../public/models') + '/';
const ex = await pipeline('feature-extraction', 'minilm', { dtype: 'q8' });
setEmbedder(async t => (await ex(t, { pooling: 'mean', normalize: true })).tolist() as number[][]);

const noteOf = (text: string) => (text === NOT_SURE ? 'not-sure' : NOTES.find(n => text.startsWith(n.answer))?.id ?? 'other-intent');
const rows = [];
for (const [q, want] of HELP_Q) { const r = await reply(q); rows.push({ q, want, got: noteOf(r.text), ok: noteOf(r.text) === want }); }
const held = [];
for (const [q, want] of HELP_HELD) { const r = await reply(q); held.push({ q, want, got: noteOf(r.text), ok: noteOf(r.text) === want }); }
const off = [];
for (const q of HELP_OFF) { const r = await reply(q); off.push({ q, got: noteOf(r.text), ok: r.text === NOT_SURE }); }
const right = rows.filter(r => r.ok).length, refused = off.filter(r => r.ok).length;
const heldRight = held.filter(r => r.ok).length;
for (const r of [...rows, ...held, ...off]) if (!r.ok) console.log('MISS', JSON.stringify(r));
console.log(`app questions: ${right}/${rows.length}; held-out: ${heldRight}/${held.length}; off-topic refused: ${refused}/${off.length}`);
if (process.env.WRITE) writeFileSync(resolve(import.meta.dirname, '../ml/reports/help.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), right, total: rows.length, heldRight, heldTotal: held.length, offRefused: refused, offTotal: off.length, rows, off }, null, 1) + '\n');
