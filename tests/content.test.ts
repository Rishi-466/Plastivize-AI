import { describe, expect, it } from 'vitest';
import { getDIYTutorial, getFunFact, getInsightDetails, getLatestInsights, getRecyclingRules, getReuseIdeas, getSustainableAlternatives, countryFromText } from '../services/content';
import { FUN_FACTS, INSIGHTS, MATERIALS } from '../data/facts';
import { REUSE } from '../data/reuse';
import { RESIN_CODES } from '../data/resins';
import { SOURCES } from '../data/sources';
import { NOTES } from '../data/notes';

describe('written content', () => {
  it('every source key used by the content exists and is a URL', () => {
    const used = [...Object.values(FUN_FACTS).flat(), ...INSIGHTS, ...Object.values(MATERIALS).flat()].flatMap(x => x!.sources);
    for (const k of used) expect(SOURCES[k], k).toBeDefined();
    for (const s of Object.values(SOURCES)) expect(s.url).toMatch(/^https:\/\//);
  });

  it('nothing is labelled live or latest', () => {
    const text = JSON.stringify([INSIGHTS, FUN_FACTS, NOTES]).toLowerCase();
    expect(text).not.toMatch(/\b(breaking news|just in|this week|real-time)\b/);
    expect(text).not.toMatch(/(?<!not )live data/);
  });

  it('reuse ideas have the shape the scanner shows, 2-3 per plastic', async () => {
    for (const code of RESIN_CODES) {
      const ideas = await getReuseIdeas(code, 'en');
      expect(ideas.length).toBeGreaterThanOrEqual(2);
      expect(ideas.length).toBeLessThanOrEqual(3);
      for (const i of ideas) expect(Object.keys(i).sort()).toEqual(['description', 'title']);
    }
  });

  it('every reuse idea has a tutorial with materials and steps', async () => {
    for (const code of RESIN_CODES) for (const g of REUSE[code]) {
      const t = await getDIYTutorial(g.title, `${code} (something)`, 'en');
      expect(t!.materials.length).toBeGreaterThan(0);
      expect(t!.steps.length).toBeGreaterThan(2);
    }
    expect(await getDIYTutorial('Unknown idea', 'PET', 'en')).toBeNull();
  });

  it('fun facts start with "Did you know..." and come from the plastic asked about', async () => {
    const f = await getFunFact('HDPE', 'en');
    expect(FUN_FACTS.HDPE.map(x => x.text)).toContain(f);
    for (const list of Object.values(FUN_FACTS)) for (const x of list) expect(x.text.startsWith('Did you know...')).toBe(true);
  });

  it('insights: one news, tip and community item per set, and refresh shows a different set', async () => {
    const a = await getLatestInsights('en');
    const b = await getLatestInsights('en');
    expect(a.map(i => i.type)).toEqual(['news', 'tip', 'community']);
    expect(a.map(i => i.id)).not.toEqual(b.map(i => i.id));
    for (const i of a) expect(Object.keys(i).sort()).toEqual(['description', 'id', 'title', 'type']);
    const d = await getInsightDetails(a[0], 'en');
    expect(d!.title).toBe(a[0].title);
    expect(d!.keyPoints.length).toBeGreaterThan(1);
    expect(d!.progress).toBeUndefined(); // no invented progress bars
  });

  it('material alternatives have every field the database screen shows', async () => {
    for (const code of ['PET', 'HDPE', 'LDPE', 'PP', 'PS']) {
      const list = await getSustainableAlternatives(code, 'en');
      expect(list.length).toBeGreaterThanOrEqual(2);
      for (const m of list) {
        expect(Object.keys(m).sort()).toEqual(['description', 'id', 'lifecycle', 'name', 'specs', 'suitability', 'suppliers']);
        expect(Object.keys(m.lifecycle).sort()).toEqual(['biodegradability', 'carbonFootprint', 'recyclingInfo']);
      }
    }
  });

  it('recycling rules: general guidance, country notes offline, and always "check locally"', async () => {
    const r = await getRecyclingRules('PET', 'London, UK', 'en');
    expect(r!.isRecyclable).toBe(true);
    expect(r!.location).toBe('London, UK'); // offline: kept as typed
    expect(r!.notes!.join(' ')).toMatch(/On-Pack Recycling Label/);
    expect(r!.notes!.at(-1)).toMatch(/check your local council/);
    const ps = await getRecyclingRules('PS', 'Berlin, Germany', 'en');
    expect(ps!.isRecyclable).toBe(false);
    expect(ps!.notes!.join(' ')).toMatch(/yellow bag/);
    expect(countryFromText('Mumbai, India')).toBe('IN');
    expect(countryFromText('Paris')).toBeNull();
  });
});
