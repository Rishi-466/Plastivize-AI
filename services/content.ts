// The written content behind the scanner, recycling guide, material database and home page insights.
// Same function names and return shapes the screens used before; everything comes from data/ and works offline.
import type { DIYTutorial, Insight, InsightDetails, MaterialDatabaseItem, RecyclingRules, ReuseIdea } from '../types';
import { COUNTRY_NOTES, EU_COUNTRIES, EU_NOTE, FUN_FACTS, INSIGHTS, MATERIALS, RULES } from '../data/facts';
import { REUSE } from '../data/reuse';
import { RESINS, toResinCode, type ResinCode } from '../data/resins';
import { findPlace } from './geo';

const codeOf = (plasticType: string): ResinCode => toResinCode(plasticType) ?? 'Other';

export async function getReuseIdeas(plasticType: string, _languageCode?: string): Promise<ReuseIdea[]> {
  return REUSE[codeOf(plasticType)].map(({ title, description }) => ({ title, description }));
}

export async function getDIYTutorial(ideaTitle: string, plasticType: string, _languageCode?: string): Promise<DIYTutorial | null> {
  const all = Object.values(REUSE).flat();
  const guide = REUSE[codeOf(plasticType)].find(g => g.title === ideaTitle) ?? all.find(g => g.title === ideaTitle);
  return guide ? { materials: [...guide.materials], steps: [...guide.steps] } : null;
}

export async function getFunFact(plasticType: string, _languageCode?: string): Promise<string> {
  const facts = FUN_FACTS[codeOf(plasticType)];
  return facts[Math.floor(Math.random() * facts.length)].text;
}

// "Refresh" shows the next set: one written news item, one tip and one community story at a time.
let round = 0;
export async function getLatestInsights(_languageCode?: string): Promise<Insight[]> {
  const pick = (type: Insight['type']) => {
    const of = INSIGHTS.filter(i => i.type === type);
    return of[round % of.length];
  };
  const set = (['news', 'tip', 'community'] as const).map(pick).map(({ id, type, title, description }) => ({ id, type, title, description }));
  round++;
  return set;
}

export async function getInsightDetails(insight: Insight, _languageCode?: string): Promise<InsightDetails | null> {
  const entry = INSIGHTS.find(i => i.id === insight.id);
  if (!entry) return null;
  const d = entry.details;
  return { title: d.title, summary: d.summary, keyPoints: [...d.keyPoints], ...(d.timeline ? { timeline: d.timeline.map(t => ({ ...t })) } : {}) };
}

export async function getSustainableAlternatives(plasticType: string, _languageCode?: string): Promise<MaterialDatabaseItem[]> {
  return (MATERIALS[codeOf(plasticType)] ?? []).map(({ sources: _s, ...m }) => structuredClone(m));
}

const ALIASES: Record<string, string> = { uk: 'GB', 'united kingdom': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', britain: 'GB', usa: 'US', us: 'US', 'united states': 'US', america: 'US', india: 'IN', germany: 'DE', deutschland: 'DE' };

/** The country code named in "London, UK" style text, without the internet. */
export function countryFromText(location: string): string | null {
  const parts = location.toLowerCase().split(/[,/]/).map(s => s.trim()).filter(Boolean);
  for (const p of parts.reverse()) if (ALIASES[p]) return ALIASES[p];
  return null;
}

/**
 * General recycling guidance for a resin, plus a national note for a few countries.
 * Rules differ by town, so the guidance says so; the place is looked up (online) only to name it properly
 * and find its country.
 */
export async function getRecyclingRules(plasticType: string, location: string, _languageCode?: string): Promise<RecyclingRules | null> {
  const code = codeOf(plasticType);
  const rule = RULES[code];
  let name = location.trim();
  let country = countryFromText(location);
  try {
    const place = await findPlace(location);
    if (place) { name = place.name; country = place.countryCode ?? country; }
  } catch { /* offline: keep what the person typed */ }
  const notes = [...rule.notes];
  if (country && COUNTRY_NOTES[country]) notes.push(COUNTRY_NOTES[country].text);
  if (country && EU_COUNTRIES.has(country)) notes.push(EU_NOTE.text);
  notes.push(`Rules differ from town to town: check your local council or waste service for ${name || 'your area'}.`);
  return { location: name, plasticType: code === 'Other' ? 'Other plastics' : code, isRecyclable: rule.isRecyclable, instructions: [...rule.instructions], notes };
}

export { RESINS };
