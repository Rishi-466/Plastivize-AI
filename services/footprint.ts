// Plastic footprint estimate: a plain formula with published item weights, shown as an estimate.
//
//   monthly kg = (bottles x 9.25 g + bags x 8.12 g + containers x 31.5 g) per week x 52 / 12 / 1000
//
//   9.25 g  average 500 ml PET water bottle, 2014 (IBWA)
//   8.12 g  conventional single-use HDPE carrier bag (Environment Agency, 2011)
//   31.5 g  670 ml polypropylene takeaway container (UNEP / Life Cycle Initiative, 2020, Table 6)
//
// The comparison is plastic packaging waste per person in the EU-27: 35.93 kg in 2024 (Eurostat env_waspac,
// value imputed by Eurostat), i.e. 2.99 kg a month. It covers all plastic packaging, not only these three items.
import type { FootprintResult } from '../types';

export const GRAMS = { bottles: 9.25, bags: 8.12, containers: 31.5 } as const;
export const WEEKS_PER_MONTH = 52 / 12;
export const EU_PACKAGING_KG_PER_YEAR = 35.93;

type Usage = { bottles: number; bags: number; containers: number };

const clean = (n: number) => (Number.isFinite(n) && n > 0 ? Math.min(n, 10000) : 0);

export function monthlyKg(usage: Usage): number {
  const g = clean(usage.bottles) * GRAMS.bottles + clean(usage.bags) * GRAMS.bags + clean(usage.containers) * GRAMS.containers;
  return (g * WEEKS_PER_MONTH) / 1000;
}

const TIPS: Record<keyof Usage, string> = {
  bottles: 'Carry a refillable water bottle: bottles are about {share}% of your estimate.',
  bags: 'Keep a reusable bag with you, and reuse it many times: bags are about {share}% of your estimate.',
  containers: 'Bring your own container for takeaways or choose eat-in: containers are about {share}% of your estimate.',
};

export async function calculateFootprint(usage: Usage, _languageCode?: string): Promise<FootprintResult | null> {
  const total = monthlyKg(usage);
  const parts = (Object.keys(GRAMS) as (keyof Usage)[])
    .map(k => ({ k, kg: (clean(usage[k]) * GRAMS[k] * WEEKS_PER_MONTH) / 1000 }))
    .filter(p => p.kg > 0)
    .sort((a, b) => b.kg - a.kg);
  const recommendations = parts.slice(0, 2).map(p => TIPS[p.k].replace('{share}', String(Math.round((p.kg / total) * 100))));
  recommendations.push('This is an estimate from typical item weights (a 500 ml bottle, a thin carrier bag, a takeaway tub). The average shown is all plastic packaging per person in the EU.');
  if (parts.length === 0) recommendations.unshift('You did not enter any single-use items. Great: keep choosing reusables.');
  return {
    monthlyFootprintKg: Math.round(total * 100) / 100,
    nationalAverageKg: Math.round((EU_PACKAGING_KG_PER_YEAR / 12) * 100) / 100,
    recommendations,
  };
}
