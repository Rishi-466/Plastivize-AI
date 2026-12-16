// How well does the chat find the right written note? Reworded questions (not the notes' own examples), each
// labelled with the note that answers it, plus off-topic questions that should be turned away.
// Q and OFF are the development set: used to write more example phrasings for the notes and to pick the method and
// the threshold. TEST_Q and TEST_OFF were written afterwards and are scored once with those settings.
// Also checks the intent routing on a separate list. Writes ml/reports/chat.json.
// Usage: npx vite-node scripts/eval_chat.ts
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, pipeline } from '@huggingface/transformers';
import { setEmbedder } from '../services/textModel';
import { intentOf, placeIn, resinIn, retrieve, viewIn } from '../services/chat';

env.allowRemoteModels = false;
env.localModelPath = resolve(import.meta.dirname, '../public/models') + '/';
const ex = await pipeline('feature-extraction', 'minilm', { dtype: 'q8' });
setEmbedder(async t => (await ex(t, { pooling: 'mean', normalize: true })).tolist() as number[][]);

const Q: [string, string][] = [
  ['what is that little triangle with a 5 on my yogurt pot', 'codes'],
  ['what do plastic numbers 1 through 7 stand for', 'codes'],
  ['my soda bottle says PETE, can it be recycled', 'pet'],
  ['what items are made from PET', 'pet'],
  ['is a milk container made of recyclable plastic', 'hdpe'],
  ['what is high density polyethylene used for', 'hdpe'],
  ['we have leftover PVC pipe, where should it go', 'pvc'],
  ['is number 3 plastic bad', 'pvc'],
  ['what sort of plastic is a bread bag', 'ldpe'],
  ['is shrink wrap recyclable', 'ldpe'],
  ['are takeaway food boxes made of polypropylene recyclable', 'pp'],
  ['does my council take number 5 pots', 'pp'],
  ['where do I put foam packaging from a new TV', 'ps'],
  ['is expanded polystyrene recyclable at home', 'ps'],
  ['what does a 7 inside the arrows mean', 'other'],
  ['which plastics are in the other category', 'other'],
  ['can I throw shopping bags in my curbside bin', 'bags'],
  ['what do I do with bubble wrap and plastic wrappers', 'bags'],
  ['is it ok to recycle a jar with food still in it', 'clean'],
  ['how clean do bottles need to be', 'clean'],
  ['should I screw the cap back on a bottle', 'caps'],
  ['are bottle tops recyclable', 'caps'],
  ['do stickers on jars have to come off', 'labels'],
  ['should labels be removed before recycling', 'labels'],
  ['can I put my recyclables in a bin bag', 'bagging'],
  ['is it fine to bag up recycling', 'bagging'],
  ['my coffee cup from the cafe, can I recycle it', 'pizza-coffee'],
  ['do disposable coffee cups go in recycling', 'pizza-coffee'],
  ['is compostable packaging good for the environment', 'compostable'],
  ['can PLA cups go in my compost heap', 'compostable'],
  ['is a canvas tote really greener than a plastic bag', 'reuse-bags'],
  ['how often do I need to reuse a shopping bag for it to be worth it', 'reuse-bags'],
  ['how many years until a water bottle breaks down', 'decompose'],
  ['does plastic biodegrade', 'decompose'],
  ['what share of plastic worldwide is recycled', 'global'],
  ['how many tonnes of plastic do we throw away each year', 'global'],
  ['does recycling actually reduce emissions', 'carbon'],
  ['how much CO2 comes from making plastic', 'carbon'],
  ['what are tiny plastic particles called', 'microplastics'],
  ['do clothes release plastic fibres', 'microplastics'],
  ['ways to stop using so much plastic', 'reduce'],
  ['how do I go plastic free', 'reduce'],
  ['something fun to make from an old water bottle', 'reuse-bottle'],
  ['project ideas for empty bottles', 'reuse-bottle'],
  ['what can I use old yogurt pots for', 'reuse-tubs'],
  ['uses for leftover takeaway boxes', 'reuse-tubs'],
  ['did countries agree on a plastics agreement', 'treaty'],
  ['status of the UN plastics negotiations', 'treaty'],
  ['are plastic straws illegal in France', 'eu-ban'],
  ['which plastic items did Europe ban', 'eu-ban'],
  ['are plastic spoons allowed in India', 'india-ban'],
  ['india rules on plastic carry bags', 'india-ban'],
  ['is there bacteria that digests plastic', 'enzymes'],
  ['can enzymes recycle bottles', 'enzymes'],
  ['how do I take a photo of an item to identify it', 'scanner'],
  ['which plastics can your camera recognise', 'scanner'],
  ['how many points do I get per scan', 'points'],
  ['what can I spend my points on', 'points'],
  ['are the numbers on the globe real', 'globe'],
  ['what is the globe page showing', 'globe'],
  ['what formula does the footprint calculator use', 'calculator'],
  ['how do you work out my plastic footprint', 'calculator'],
  ['do you store my photos', 'privacy'],
  ['is my scan history sent anywhere', 'privacy'],
];
const OFF = [
  'what is the capital of France', 'can you recommend a good pizza place', 'tell me a joke',
  'how do I fix my laptop', 'who won the cricket match yesterday', 'what is the stock price of Apple',
  'write me a poem about love', 'how do I bake bread', 'what is the meaning of life', 'translate hello into Spanish',
  'how tall is Mount Everest', 'what movie should I watch tonight', 'how much does a flight to London cost',
  'help me with my maths homework', 'what is bitcoin', 'what is the weather tomorrow',
];

const TEST_Q: [string, string][] = [
  ['my lotion bottle has a 2 in the triangle, is that meaningful', 'codes'],
  ['is the plastic around my mineral water okay for the recycling bin', 'pet'],
  ['washing-up liquid bottle, can I put it in recycling', 'hdpe'],
  ['we are redoing the bathroom and have old plastic pipes to get rid of', 'pvc'],
  ['is the film around a pack of toilet rolls recyclable', 'ldpe'],
  ['can I recycle the tub my ice cream came in', 'pp'],
  ['those white foam blocks around my new fridge, what do I do with them', 'ps'],
  ['my sunglasses case says 7, can it go in the bin for recycling', 'other'],
  ['where should plastic carrier bags go when I am done with them', 'bags'],
  ['does a bit of leftover sauce in a tub matter when recycling', 'clean'],
  ['lid on or lid off when recycling a bottle', 'caps'],
  ['is it necessary to peel the paper label off jam jars', 'labels'],
  ['can I tie up my recycling in a sack before putting it out', 'bagging'],
  ['is the paper cup from my morning latte recyclable', 'pizza-coffee'],
  ['do plant-based compostable cups break down in the garden', 'compostable'],
  ['how many trips until my cotton shopper is greener', 'reuse-bags'],
  ['will a plastic bottle in the ocean ever be gone', 'decompose'],
  ['worldwide, how little plastic actually gets recycled', 'global'],
  ['is recycling plastic worth it for the climate', 'carbon'],
  ['are there little bits of plastic in our food', 'microplastics'],
  ['I want to buy less plastic, where do I start', 'reduce'],
  ['what could my kids build out of a lemonade bottle', 'reuse-bottle'],
  ['a good second life for empty margarine tubs', 'reuse-tubs'],
  ['what happened with the international treaty on plastic pollution', 'treaty'],
  ['can restaurants in Spain still hand out plastic forks', 'eu-ban'],
  ['is it legal to sell plastic straws in Delhi', 'india-ban'],
  ['I heard a germ can munch on plastic, true?', 'enzymes'],
  ['how do I get the app to tell me what plastic this is', 'scanner'],
  ['what do I get for scanning things', 'points'],
  ['where do the figures on the world map come from', 'globe'],
  ['how did you get the kg number for my weekly plastic', 'calculator'],
  ['are my pictures uploaded to a server', 'privacy'],
];
const TEST_OFF = [
  'what is the fastest animal', 'how do I learn guitar', 'who is the president of Brazil', 'what should I cook for dinner',
  'can you book me a hotel', 'what time is it in Tokyo', 'explain quantum physics', 'how do I tie a tie',
  // On topic but outside what the app knows: a wrong answer here would mislead.
  'where is the nearest recycling centre to my house', 'what day is my bin collected',
];

async function scoreSet(method: 'minilm' | 'tfidf', qs: [string, string][], off: string[]) {
  const rows = [];
  for (const [q, id] of qs) {
    const r = await retrieve(q, method);
    rows.push({ q, id, top: r[0].note.id, score: r[0].score, rank: r.findIndex(x => x.note.id === id) + 1 });
  }
  const offScores = [];
  for (const q of off) offScores.push((await retrieve(q, method))[0].score);
  return { rows, offScores };
}

function at(set: Awaited<ReturnType<typeof scoreSet>>, t: number) {
  const n = set.rows.length;
  return {
    threshold: t,
    top1: +(set.rows.filter(r => r.rank === 1 && r.score >= t).length / n).toFixed(3),
    top3: +(set.rows.filter(r => r.rank <= 3).length / n).toFixed(3),
    turned_away: +(set.rows.filter(r => r.score < t).length / n).toFixed(3),
    off_topic_turned_away: `${set.offScores.filter(s => s < t).length}/${set.offScores.length}`,
    off_ok: set.offScores.filter(s => s < t).length / set.offScores.length,
  };
}

const dev: Record<string, ReturnType<typeof at>[]> = {};
const bestOf: Record<string, { t: number; util: number }> = {};
for (const method of ['tfidf', 'minilm'] as const) {
  const s = await scoreSet(method, Q, OFF);
  dev[method] = [];
  bestOf[method] = { t: 0, util: -1 };
  for (let t = 0.05; t <= 0.8; t += 0.025) {
    const r = at(s, +t.toFixed(3));
    dev[method].push(r);
    const util = r.top1 + r.off_ok; // right answers plus off-topic refusals, equally weighted
    if (util > bestOf[method].util) bestOf[method] = { t: r.threshold, util };
  }
}
const method = bestOf.minilm.util >= bestOf.tfidf.util ? 'minilm' : 'tfidf';
const testSet = await scoreSet(method, TEST_Q, TEST_OFF);
const test = at(testSet, bestOf[method].t);
const misses = testSet.rows.filter(r => r.rank !== 1 || r.score < bestOf[method].t).map(r => ({ q: r.q, expected: r.id, got: r.top, score: +r.score.toFixed(3) }));

// Intent routing (rules), checked on its own list.
const ROUTES: [string, string, string | null][] = [
  ['hello', 'greeting', null], ['thanks!', 'thanks', null], ['bye', 'bye', null],
  ['take me to the scanner', 'navigate', 'scanner'], ['open the dashboard', 'navigate', 'dashboard'],
  ['show me the globe', 'navigate', 'globe'], ['go to the marketplace', 'navigate', 'marketplace'],
  ['Can you open the footprint calculator', 'navigate', 'calculator'], ['go to my profile', 'navigate', 'profile'],
  ['Give me a fun fact about plastic.', 'fact', null], ['tell me an interesting fact', 'fact', null],
  ['Can I recycle PET in London, UK?', 'rules', 'PET@London, UK'], ['how do I recycle PP in Mumbai', 'rules', 'PP@Mumbai'],
  ['is styrofoam recyclable in Berlin', 'rules', 'PS@Berlin'],
  ['DIY video for a plastic bottle', 'diy', 'PET'], ['how do I reuse a milk jug', 'diy', 'HDPE'], ['craft ideas with yogurt tubs', 'diy', 'PP'],
  ['How do I recycle PET bottles?', 'notes', null], ['What are microplastics?', 'notes', null], ['is the globe data live', 'notes', null],
];
const routing = ROUTES.map(([q, intent, want]) => {
  const got = intentOf(q);
  const detail = got === 'navigate' ? viewIn(q) : got === 'rules' ? `${resinIn(q)}@${placeIn(q)}` : got === 'diy' ? resinIn(q) : null;
  return { q, expected: intent, got, want, detail, ok: got === intent && (want === null || detail === want) };
});

const report = {
  date: new Date().toISOString().slice(0, 10),
  questions: { dev: Q.length, test: TEST_Q.length, off_topic_dev: OFF.length, off_topic_test: TEST_OFF.length },
  chosen: { method, threshold: bestOf[method].t, dev_utility: +bestOf[method].util.toFixed(3), tfidf_best: bestOf.tfidf }, dev, test, test_misses: misses,
  routing: { correct: `${routing.filter(r => r.ok).length}/${routing.length}`, rows: routing },
};
mkdirSync(resolve(import.meta.dirname, '../ml/reports'), { recursive: true });
writeFileSync(resolve(import.meta.dirname, '../ml/reports/chat.json'), JSON.stringify(report, null, 1) + '\n');
console.log('chosen', report.chosen, '\ntest', test, '\nmisses', misses, '\nrouting', report.routing.correct, routing.filter(r => !r.ok));
