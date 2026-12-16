// The globe's plastic data and place search.
//   Place search: Open-Meteo geocoding (free, no key; https://open-meteo.com/en/docs/geocoding-api). Without the
//   internet it falls back to the cities on the globe and the country names in the bundled data.
//   Analysis: published estimates bundled in public/data/plastic-geo.json (built by ml/build_geo.py from the OECD
//   Global Plastics Outlook and Our World in Data). Which country a point is in comes from bundled Natural Earth
//   outlines, so the analysis works offline. Nothing is invented: a place without data says so.
import type { GeoAnalysisResult } from '../types';
import { majorCities } from '../components/data/cities';

export interface Region { name: string; fate2019: Record<string, number>; trend: Record<string, number>; polymers2019: Record<string, number> }
export interface Country { name: string; iso2: string; region: string; percap?: number; percapYear?: number; mis?: number; misYear?: number; ocean?: number; oceanYear?: number }
export interface GeoData { built: string; regions: Record<string, Region>; countries: Record<string, Country> }
export type Outline = { iso: string; p: number[][][][] };

type Loader = (file: 'plastic-geo.json' | 'countries-110m.json') => Promise<unknown>;
let loader: Loader = file => fetch(`${import.meta.env.BASE_URL}data/${file}`).then(r => {
  if (!r.ok) throw new Error(`could not load ${file}`);
  return r.json();
});
/** Tests and Node scripts read the files from disk instead. */
export function setGeoLoader(l: Loader) { loader = l; data = null; }

let data: Promise<{ geo: GeoData; outlines: Outline[] }> | null = null;
function load() {
  data ??= Promise.all([loader('plastic-geo.json'), loader('countries-110m.json')]).then(([geo, outlines]) => ({ geo: geo as GeoData, outlines: outlines as Outline[] }));
  data.catch(() => { data = null; });
  return data;
}

function inRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** ISO alpha-3 of the country containing the point; a point within ~1.5 degrees of a coast counts for that country. */
export function countryAt(outlines: Outline[], lat: number, lng: number): string | null {
  for (const o of outlines) for (const poly of o.p) if (inRing(lng, lat, poly[0]) && !poly.slice(1).some(h => inRing(lng, lat, h))) return o.iso;
  let best: string | null = null, bestD = 1.5 * 1.5;
  for (const o of outlines) for (const poly of o.p) for (const [x, y] of poly[0]) {
    const d = (x - lng) ** 2 + (y - lat) ** 2;
    if (d < bestD) { bestD = d; best = o.iso; }
  }
  return best;
}

/** Whole-number percentages that add up to exactly 100 (largest remainder). */
export function percentages(parts: { name: string; value: number }[]): { name: string; value: number }[] {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (total <= 0) return parts.map(p => ({ name: p.name, value: 0 }));
  const raw = parts.map(p => (p.value / total) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  const missing = 100 - out.reduce((s, v) => s + v, 0);
  for (let k = 0; k < missing; k++) out[order[k][1]]++;
  return parts.map((p, i) => ({ name: p.name, value: out[i] }));
}

const POLYMERS: [string, string][] = [['PET', 'PET'], ['HDPE', 'HDPE'], ['LDPE_LLDPE', 'LDPE'], ['PP', 'PP'], ['PS', 'PS'], ['PVC', 'PVC']];
const FATES: [string, string][] = [['REC', 'Recycled'], ['INC', 'Incinerated'], ['LAN', 'Landfilled'], ['MIS', 'Mismanaged'], ['LIT', 'Littered']];

function sumRegions(regions: Region[]): Region {
  const add = (key: 'fate2019' | 'trend' | 'polymers2019') => {
    const out: Record<string, number> = {};
    for (const r of regions) for (const [k, v] of Object.entries(r[key])) out[k] = (out[k] ?? 0) + v;
    return out;
  };
  return { name: 'World', fate2019: add('fate2019'), trend: add('trend'), polymers2019: add('polymers2019') };
}

const mt = (v: number) => (v >= 10 ? v.toFixed(0) : v.toFixed(1));

/** Builds the analysis panel for one place from the bundled published data. */
export function analyse(geo: GeoData, iso: string | null, locationName?: string): GeoAnalysisResult {
  const country = iso ? geo.countries[iso] : undefined;
  const region = country ? geo.regions[country.region] : sumRegions(Object.values(geo.regions));
  const p = region.polymers2019;
  const named = POLYMERS.map(([k, name]) => ({ name, value: p[k] ?? 0 }));
  const composition = percentages([...named, { name: 'Other', value: Math.max(0, (p.TOTAL ?? 0) - named.reduce((s, n) => s + n.value, 0)) }]);
  const management = percentages(FATES.map(([k, name]) => ({ name, value: region.fate2019[k] ?? 0 })));
  const years = Object.keys(region.trend).sort().slice(-5);
  const share = (n: string) => management.find(m => m.name === n)!.value;
  const total2019 = region.fate2019.TOTAL ?? 0;
  const regionLabel = country ? `the ${region.name} region` : 'the world';
  const place = locationName || country?.name || 'Open ocean';

  const keyStats: GeoAnalysisResult['keyStats'] = [];
  if (country?.percap !== undefined) keyStats.push({ stat: 'Plastic waste per person', value: `${Math.round(country.percap)} kg/yr`, description: `${country.name}, ${country.percapYear} estimate (Jambeck et al. 2015)` });
  else keyStats.push({ stat: country ? 'Region plastic waste' : 'World plastic waste', value: `${mt(total2019)} Mt`, description: `${region.name}, 2019 estimate (OECD)` });
  if (country?.mis !== undefined) keyStats.push({ stat: 'Mismanaged per person', value: `${country.mis < 10 ? country.mis.toFixed(1) : Math.round(country.mis)} kg/yr`, description: `${country.name}, ${country.misYear} estimate (Meijer et al. 2021)` });
  else keyStats.push({ stat: 'Mismanaged', value: `${share('Mismanaged') + share('Littered')}%`, description: `${region.name}, 2019 estimate (OECD)` });
  keyStats.push({ stat: 'Recycled', value: `${share('Recycled')}%`, description: `${region.name}, 2019 estimate (OECD)` });

  const summary = country
    ? `${place} is counted in ${regionLabel} of the OECD Global Plastics Outlook. In 2019 that region produced about ${mt(total2019)} million tonnes of plastic waste: ${share('Recycled')}% was recycled and ${share('Mismanaged') + share('Littered')}% was mismanaged or littered.`
    : `This point is not on land with country data, so these are world figures. In 2019 the world produced about ${mt(total2019)} million tonnes of plastic waste: ${share('Recycled')}% was recycled and ${share('Mismanaged') + share('Littered')}% was mismanaged or littered.`;
  const dataRationale = `Published estimates, not live measurements. Charts: OECD Global Plastics Outlook for ${country ? `the ${region.name} region` : 'the world'} (2019 and 2015-2019).` +
    (country?.percap !== undefined || country?.mis !== undefined ? ' Per-person figures: Jambeck et al. (2015, 2010 data) and Meijer et al. (2021, 2019 data), via Our World in Data.' : '') +
    (country && country.percap === undefined && country.mis === undefined ? ` No country-level figures are published for ${country.name}, so regional figures are shown.` : '');

  return {
    locationName: place,
    summary,
    dataRationale,
    keyStats,
    wasteComposition: composition,
    wasteManagement: management,
    generationTrend: years.map(y => ({ year: y, waste_in_million_tons: Math.round(region.trend[y] * 10) / 10 })),
  };
}

export async function getPlasticGeoAnalysis(lat: number, lng: number, _languageCode?: string, locationName?: string): Promise<GeoAnalysisResult | null> {
  const { geo, outlines } = await load();
  return analyse(geo, countryAt(outlines, lat, lng), locationName);
}

export interface Place { lat: number; lng: number; name: string; countryCode?: string }

const GEOCODER = 'https://geocoding-api.open-meteo.com/v1/search';

/** Offline fallback: a globe city or a country name from the bundled data. */
async function findOffline(query: string): Promise<Place | null> {
  const q = query.toLowerCase().split(',')[0].trim();
  const city = majorCities.find(c => c.name.toLowerCase() === q);
  if (city) return { lat: city.lat, lng: city.lng, name: `${city.name}, ${city.country}` };
  try {
    const { geo, outlines } = await load();
    const iso = Object.keys(geo.countries).find(k => geo.countries[k].name.toLowerCase() === q);
    const o = iso && outlines.find(x => x.iso === iso);
    if (!o) return null;
    const ring = o.p.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    const xs = ring.map(r => r[0]), ys = ring.map(r => r[1]);
    return { lat: (Math.min(...ys) + Math.max(...ys)) / 2, lng: (Math.min(...xs) + Math.max(...xs)) / 2, name: geo.countries[iso].name, countryCode: geo.countries[iso].iso2 || undefined };
  } catch {
    return null;
  }
}

/** Finds a place by name. Online: Open-Meteo geocoding; offline or on error: the bundled names. */
export async function findPlace(query: string, language = 'en'): Promise<Place | null> {
  const name = query.trim().split(',')[0].trim();
  if (!name) return null;
  try {
    const url = `${GEOCODER}?name=${encodeURIComponent(name)}&count=5&language=${encodeURIComponent(language)}&format=json`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`geocoder ${r.status}`);
    const j = await r.json() as { results?: { name: string; latitude: number; longitude: number; country?: string; admin1?: string; country_code?: string }[] };
    // "London, UK": prefer the result in the named country when the query gives one.
    const hint = query.split(',').slice(1).join(' ').trim().toLowerCase();
    const results = j.results ?? [];
    const hit = results.find(x => hint && (x.country?.toLowerCase().includes(hint) || x.country_code?.toLowerCase() === hint || (hint === 'uk' && x.country_code === 'GB') || (hint === 'usa' && x.country_code === 'US'))) ?? results[0];
    if (hit) return { lat: hit.latitude, lng: hit.longitude, name: [hit.name, hit.admin1 !== hit.name ? hit.admin1 : null, hit.country].filter(Boolean).join(', '), countryCode: hit.country_code };
    return await findOffline(query);
  } catch {
    return findOffline(query);
  }
}

export async function geocodeLocation(query: string, languageCode = 'en'): Promise<{ lat: number; lng: number; foundLocationName: string }> {
  const p = await findPlace(query, languageCode);
  if (!p) throw new Error('Failed to geocode location.');
  return { lat: p.lat, lng: p.lng, foundLocationName: p.name };
}
