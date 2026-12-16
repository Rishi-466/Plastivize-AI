import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyse, countryAt, geocodeLocation, getPlasticGeoAnalysis, percentages, type GeoData, type Outline } from '../services/geo';

const geo: GeoData = JSON.parse(readFileSync(resolve(__dirname, '../public/data/plastic-geo.json'), 'utf8'));
const outlines: Outline[] = JSON.parse(readFileSync(resolve(__dirname, '../public/data/countries-110m.json'), 'utf8'));
const sum = (xs: { value: number }[]) => xs.reduce((s, x) => s + x.value, 0);

describe('globe data', () => {
  it('finds the country under a point', () => {
    expect(countryAt(outlines, 28.6, 77.2)).toBe('IND');   // Delhi
    expect(countryAt(outlines, 48.86, 2.35)).toBe('FRA');  // Paris (ISO_A3 -99 in Natural Earth)
    expect(countryAt(outlines, 40.71, -74.0)).toBe('USA'); // New York (coast)
    expect(countryAt(outlines, -30, -30)).toBeNull();      // South Atlantic
  });

  it('percentages always add up to 100', () => {
    expect(sum(percentages([{ name: 'a', value: 1 }, { name: 'b', value: 1 }, { name: 'c', value: 1 }]))).toBe(100);
    expect(sum(percentages([{ name: 'a', value: 0 }]))).toBe(0);
  });

  it('India: OECD region charts and country figures from the published data', () => {
    const r = analyse(geo, 'IND', 'Delhi, India');
    expect(r.locationName).toBe('Delhi, India');
    expect(sum(r.wasteComposition)).toBe(100);
    expect(sum(r.wasteManagement)).toBe(100);
    expect(r.wasteComposition.map(c => c.name)).toEqual(['PET', 'HDPE', 'LDPE', 'PP', 'PS', 'PVC', 'Other']);
    expect(r.generationTrend.map(t => t.year)).toEqual(['2015', '2016', '2017', '2018', '2019']);
    expect(r.generationTrend[4].waste_in_million_tons).toBeCloseTo(geo.regions.IND.trend['2019'], 1);
    expect(r.keyStats).toHaveLength(3);
    expect(r.keyStats[0].stat).toBe('Plastic waste per person');
    expect(r.keyStats[0].value).toBe(`${Math.round(geo.countries.IND.percap!)} kg/yr`);
    expect(r.dataRationale).toMatch(/not live/);
  });

  it('open ocean shows world totals (about 353 Mt and 9% recycled in 2019)', () => {
    const r = analyse(geo, null);
    expect(r.locationName).toBe('Open ocean');
    expect(r.generationTrend[4].waste_in_million_tons).toBeCloseTo(353.3, 0);
    expect(r.wasteManagement.find(m => m.name === 'Recycled')!.value).toBe(9);
  });

  it('puts countries in the right region and gives that region\'s total', () => {
    const text = (iso: string) => analyse(geo, iso).summary;
    expect(text('IDN')).toMatch(/Other Asia region.*about 25 million tonnes/);
    expect(text('AUS')).toMatch(/Australia and New Zealand region.*about 1\.9 million tonnes/);
    expect(text('BRA')).toMatch(/Latin America region.*about 19 million tonnes/);
    for (const iso of Object.keys(geo.countries)) expect(text(iso)).not.toMatch(/about 0\.0 /);
    expect(analyse(geo, null).summary).toMatch(/about 353 million tonnes/);
  });

  it('a country without per-person data says so and uses the region', () => {
    const iso = Object.keys(geo.countries).find(k => geo.countries[k].percap === undefined && geo.countries[k].mis === undefined && outlines.some(o => o.iso === k))!;
    const r = analyse(geo, iso);
    expect(r.keyStats[0].stat).toBe('Region plastic waste');
    expect(r.dataRationale).toMatch(/No country-level figures/);
  });

  it('end to end, offline: click on the globe and search a globe city by name', async () => {
    const r = (await getPlasticGeoAnalysis(35.68, 139.69, 'en'))!;
    expect(r.locationName).toBe('Japan');
    const g = await geocodeLocation('Lagos', 'en');
    expect(g.foundLocationName).toBe('Lagos, Nigeria');
    const c = await geocodeLocation('Kenya', 'en');
    expect(c.foundLocationName).toBe('Kenya');
    await expect(geocodeLocation('Nowhere-ville 123', 'en')).rejects.toThrow();
  });
});
