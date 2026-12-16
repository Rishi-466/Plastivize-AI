// The recycling assistant, on the device. How a message is answered:
//   1. Greetings, thanks and goodbyes get short replies.
//   2. "Take me to the scanner" style requests open that screen.
//   3. "Can I recycle PP in Berlin?" gets the general recycling guidance for that plastic, with a national note
//      for a few countries (services/content.ts getRecyclingRules).
//   3a. Questions about the nearest recycling centre or collection days say plainly that the app does not know them.
//   3b. "Give me a fun fact" gets one of the written facts (data/facts.ts).
//   4. "How do I reuse a bottle?" / "DIY video for a milk jug" gets a written step-by-step guide (data/reuse.ts).
//   5. Anything else is matched to the closest written note (data/notes.ts) with MiniLM sentence embeddings, or
//      word TF-IDF if the model cannot load. Below the threshold the reply is a polite "I'm not sure".
//      If another note is almost as close, its example question is offered too.
// Method and thresholds were chosen on the development questions of scripts/eval_chat.ts (see MODEL_CARD_CHAT.md).
import type { View } from '../types';
import { BYE, GREETING, LOCAL, NOT_SURE, NOTES, THANKS, type Note } from '../data/notes';
import { REUSE } from '../data/reuse';
import { RESIN_CODES, toResinCode, type ResinCode } from '../data/resins';
import { getFunFact, getRecyclingRules } from './content';
import { buildIndex, search } from './retrieval';
import { cosine, embed, remember } from './textModel';

export const NOTE_THRESHOLD = 0.425; // MiniLM cosine, chosen on the development questions (scripts/eval_chat.ts)
export const TFIDF_THRESHOLD = 0.625; // TF-IDF cosine, same questions; used only if the model cannot load

export const DOCS = NOTES.flatMap(n => n.examples.map(text => ({ note: n, text })));

let noteVectors: Promise<void> | null = null;
const loadNoteVectors = () => (noteVectors ??= typeof window === 'undefined' ? Promise.resolve() : fetch(`${import.meta.env.BASE_URL}models/note-vectors.json`)
  .then(r => r.json())
  .then((v: { texts?: unknown; vectors?: unknown }) => { if (Array.isArray(v.texts) && Array.isArray(v.vectors)) remember(v.texts as string[], v.vectors as number[][]); })
  .catch(() => { /* the model works them out instead */ }));
let tfidf: ReturnType<typeof buildIndex> | null = null;

export type Intent = 'greeting' | 'thanks' | 'bye' | 'local' | 'navigate' | 'fact' | 'rules' | 'diy' | 'notes';

const VIEWS: [RegExp, View][] = [
  [/\b(scanner|scan|camera)\b/, 'scanner'],
  [/\b(dashboard|stats|progress)\b/, 'dashboard'],
  [/\b(calculator|footprint)\b/, 'calculator'],
  [/\b(globe|map|world)\b/, 'globe'],
  [/\b(marketplace|market|rewards?|shop)\b/, 'marketplace'],
  [/\b(material database|database|alternatives|materials)\b/, 'database'],
  [/\b(recycling guide|guide|rules)\b/, 'guide'],
  [/\b(community|challenges?)\b/, 'community'],
  [/\b(profile|account|settings)\b/, 'profile'],
  [/\b(about)\b/, 'about'],
  [/\b(contact|support)\b/, 'contact'],
  [/\b(chat|assistant)\b/, 'chatbot'],
  [/\b(home|start|main)\b/, 'home'],
];
const NAV = /^(please |can you |could you )?(take me|go|bring me|navigate|open|show me|switch|jump)\b|\b(take me to|go to|open the|show me the|navigate to)\b/;

/** The screen a navigation request names, or null. */
export function viewIn(message: string): View | null {
  const m = message.toLowerCase();
  if (!NAV.test(m)) return null;
  for (const [re, view] of VIEWS) if (re.test(m)) return view;
  return null;
}

// Everyday item words -> the resin they are usually made of.
const ITEMS: [RegExp, ResinCode][] = [
  [/\b(water|soda|drink|pop|juice)?\s?bottles?\b/, 'PET'],
  [/\b(milk (jug|carton|bottle)s?|jugs?|detergent|shampoo|bleach)\b/, 'HDPE'],
  [/\b(pipes?|vinyl|cling ?film|blister)\b/, 'PVC'],
  [/\b(bags?|film|wrap|wrappers?)\b/, 'LDPE'],
  [/\b(tubs?|takeaway|take-away|yogh?urt|containers?|lids?|caps?)\b/, 'PP'],
  [/\b(foam|styrofoam|polystyrene|packing peanuts?|trays?)\b/, 'PS'],
];

/** The resin a message talks about: a code or name ("PET", "number 5") first, then an everyday item word. */
export function resinIn(message: string): ResinCode | null {
  const m = message.toLowerCase();
  const num = m.match(/\b(?:number|no\.?|code|#|type)\s?([1-7])\b/);
  if (num) return toResinCode(num[1]);
  for (const w of m.match(/[a-z0-9-]+/g) ?? []) {
    if (/^(pet|pete|hdpe|pe-hd|pvc|ldpe|pe-ld|pp|ps|eps|polypropylene|polystyrene|styrofoam)$/.test(w)) return toResinCode(w);
  }
  for (const [re, code] of ITEMS) if (re.test(m)) return code;
  return null;
}

/** "Can I recycle PET in London, UK?" -> "London, UK". */
export function placeIn(message: string): string | null {
  const m = message.replace(/[?!.]+$/, '').match(/\b(?:in|at|near|around)\s+([A-Z][A-Za-z .,'-]{1,50})$/);
  if (!m) return null;
  const place = m[1].replace(/\b(today|now|please)\b/gi, '').replace(/[ ,]+$/, '').trim();
  return place || null;
}

export function intentOf(message: string): Intent {
  const m = message.toLowerCase().trim();
  if (m.length < 30 && /^(hi|hey|hello|hiya|good (morning|afternoon|evening)|namaste)\b/.test(m)) return 'greeting';
  if (m.length < 40 && /^(thanks|thank you|thx|ty|cheers|great,? thanks)\b/.test(m)) return 'thanks';
  if (m.length < 30 && /^(bye|goodbye|see you|good night)\b/.test(m)) return 'bye';
  if (/\b(nearest|closest|near me|nearby|opening hours|(collection|bin|recycling) day|what day)\b/.test(m) && /\b(recycl\w*|bins?|centres?|centers?|drop[- ]?off|collect\w*|facilit\w*|tip|dump)\b/.test(m)) return 'local';
  if (viewIn(message)) return 'navigate';
  if (/\b(fun|interesting|surprising|random|cool) fact\b|\bdid you know\b|\btell me (a|something) (fact|interesting)/.test(m)) return 'fact';
  if (/\brecycl/.test(m) && placeIn(message) && resinIn(message)) return 'rules';
  if (/\b(video|tutorial|diy|upcycl|craft|step[- ]by[- ]step)\b|\bhow (do|can|could|should) i (reuse|re-use|make)\b|\b(reuse|re-use) (a|an|my|old|the)\b/.test(m) && resinIn(message)) return 'diy';
  return 'notes';
}

/** The closest notes for a message, best first, with their similarity. */
export async function retrieve(message: string, method: 'minilm' | 'tfidf' = 'minilm'): Promise<{ note: Note; score: number; threshold: number }[]> {
  let scores: number[] | null = null;
  let threshold = NOTE_THRESHOLD;
  if (method === 'minilm') {
    try {
      await loadNoteVectors();
      const [q, ...docs] = await embed([message, ...DOCS.map(d => d.text)]);
      scores = docs.map(d => cosine(q, d));
    } catch { /* fall back to TF-IDF below */ }
  }
  if (!scores) {
    tfidf ??= buildIndex(DOCS.map(d => d.text));
    scores = search(tfidf, message);
    threshold = TFIDF_THRESHOLD;
  }
  const best = new Map<Note, number>();
  scores.forEach((s, i) => best.set(DOCS[i].note, Math.max(best.get(DOCS[i].note) ?? -1, s)));
  return [...best].map(([note, score]) => ({ note, score, threshold })).sort((a, b) => b.score - a.score);
}

const LABEL: Record<View, string> = {
  home: 'Home', scanner: 'the Scanner', dashboard: 'your Dashboard', calculator: 'the Footprint Calculator', chatbot: 'the chat',
  community: 'Community', globe: 'the Globe', profile: 'your Profile', about: 'About', contact: 'Contact', guide: 'the Recycling Guide',
  marketplace: 'the Marketplace', database: 'the Material Database',
};

async function rulesReply(message: string): Promise<string> {
  const code = resinIn(message)!;
  const place = placeIn(message)!;
  const r = (await getRecyclingRules(code, place))!;
  const head = r.isRecyclable ? `${r.plasticType} is widely recyclable.` : `${r.plasticType} is generally not recyclable at home.`;
  return `${head} ${r.instructions.join(' ')} ${(r.notes ?? []).join(' ')}`;
}

function diyReply(message: string): string {
  const code = resinIn(message)!;
  const [g] = REUSE[code];
  const steps = g.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  const q = encodeURIComponent(`${g.title} DIY`);
  return `Here's a written guide: ${g.title}. ${g.description}\nYou'll need: ${g.materials.join(', ')}.\n${steps}\nWant a video? [Search YouTube for "${g.title}"](https://www.youtube.com/results?search_query=${q}). Scan the item for more ideas.`;
}

export interface ChatReply { text: string; view?: View }

export async function reply(message: string): Promise<ChatReply> {
  switch (intentOf(message)) {
    case 'greeting': return { text: GREETING };
    case 'thanks': return { text: THANKS };
    case 'bye': return { text: BYE };
    case 'local': return { text: LOCAL };
    case 'navigate': { const view = viewIn(message)!; return { text: `Done! I've opened ${LABEL[view]}.`, view }; }
    case 'fact': return { text: await getFunFact(resinIn(message) ?? RESIN_CODES[Math.floor(Math.random() * RESIN_CODES.length)]) };
    case 'rules': return { text: await rulesReply(message) };
    case 'diy': return { text: diyReply(message) };
  }
  const [top, next] = await retrieve(message);
  if (top.score < top.threshold) return { text: NOT_SURE };
  const also = next && next.score >= top.threshold && top.score - next.score < 0.1 ? `\nNot what you meant? Try: "${next.note.examples[0]}"` : '';
  return { text: top.note.answer + also };
}
