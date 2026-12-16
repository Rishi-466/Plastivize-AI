// Trial: could a small open instruction model answer the chat instead of the written notes?
// Runs Qwen2.5-0.5B-Instruct (Apache-2.0, 8-bit ONNX) with the app's original assistant instructions on test
// messages and records the time and the full replies, to compare with the notes (see MODEL_CARD_CHAT.md).
// The model is not part of this repository (about 500 MB). Point the script at a folder holding the
// onnx-community/Qwen2.5-0.5B-Instruct export:  npx vite-node scripts/measure_llm.ts /path/to/models-folder
// Writes ml/reports/llm_trial.json.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, pipeline } from '@huggingface/transformers';

const dir = process.argv[2];
if (!dir) throw new Error('usage: npx vite-node scripts/measure_llm.ts <folder containing qwen2.5-0.5b-instruct/>');
env.allowRemoteModels = false;
env.localModelPath = resolve(dir) + '/';

const SYSTEM = 'You are a friendly and helpful assistant for PLASTIVIZE, an app focused on plastic recycling and sustainability. Provide factual, neutral, and encouraging information. Keep your answers concise (2-3 sentences max) and easy to understand. You must respond in English.';
const MESSAGES = [
  'What does the number 5 in the recycling triangle mean?',
  'Can I recycle styrofoam cups?',
  'Should I put plastic bags in the recycling bin?',
  'Are PVC pipes recyclable at home?',
  'How many times must I reuse a cotton bag to beat a plastic bag?',
  'What share of plastic waste is recycled worldwide?',
  'Can I burn PVC?',
  'Where is the nearest recycling centre in Leeds?',
];

const t0 = performance.now();
const gen = await pipeline('text-generation', 'qwen2.5-0.5b-instruct', { dtype: 'q8' });
const loadS = (performance.now() - t0) / 1000;
const rows = [];
for (const m of MESSAGES) {
  const t = performance.now();
  const out: any = await gen([{ role: 'system', content: SYSTEM }, { role: 'user', content: m }], { max_new_tokens: 120, do_sample: false, repetition_penalty: 1.1 });
  const reply = out[0].generated_text.at(-1).content;
  const s = (performance.now() - t) / 1000;
  rows.push({ message: m, seconds: +s.toFixed(2), reply });
  console.log(`\n[${s.toFixed(1)} s] ${m}\n${reply}`);
}
writeFileSync(resolve(import.meta.dirname, '../ml/reports/llm_trial.json'), JSON.stringify({
  date: new Date().toISOString().slice(0, 10), model: 'onnx-community/Qwen2.5-0.5B-Instruct q8 (model_quantized.onnx)',
  runtime: 'transformers.js in Node, CPU', load_seconds: +loadS.toFixed(1), rows }, null, 1) + '\n');
