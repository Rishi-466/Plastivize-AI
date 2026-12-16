import { describe, expect, it } from 'vitest';
import { calculateFootprint, monthlyKg } from '../services/footprint';

describe('footprint estimate', () => {
  it('is the published item weights x weekly counts x 52/12', () => {
    expect(monthlyKg({ bottles: 10, bags: 0, containers: 0 })).toBeCloseTo(10 * 9.25 * 52 / 12 / 1000, 9);
    expect(monthlyKg({ bottles: 0, bags: 5, containers: 2 })).toBeCloseTo((5 * 8.12 + 2 * 31.5) * 52 / 12 / 1000, 9);
  });

  it('ignores negative, non-numeric and absurd input', () => {
    expect(monthlyKg({ bottles: -5, bags: NaN, containers: 0 })).toBe(0);
    expect(monthlyKg({ bottles: 1e9, bags: 0, containers: 0 })).toBeCloseTo(10000 * 9.25 * 52 / 12 / 1000, 6);
  });

  it('returns the shape the calculator shows, with the Eurostat EU average', async () => {
    const r = (await calculateFootprint({ bottles: 7, bags: 3, containers: 4 }, 'en'))!;
    expect(Object.keys(r).sort()).toEqual(['monthlyFootprintKg', 'nationalAverageKg', 'recommendations']);
    expect(r.monthlyFootprintKg).toBeCloseTo(0.93, 2);
    expect(r.nationalAverageKg).toBe(2.99);
    expect(r.recommendations[0]).toMatch(/container/); // containers are the biggest share here
    expect(r.recommendations.length).toBe(3);
  });

  it('says something useful for zero use', async () => {
    const r = (await calculateFootprint({ bottles: 0, bags: 0, containers: 0 }, 'en'))!;
    expect(r.monthlyFootprintKg).toBe(0);
    expect(r.recommendations[0]).toMatch(/did not enter/);
  });
});
