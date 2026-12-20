import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { PALETTE, BRAND } from '../tailwind.config.js';

// WCAG 2.x contrast of the text and fill pairs the screens use, in both modes (AA: 4.5 for text).
const S = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

type Mode = 'light' | 'dark';
type Scale = keyof Omit<typeof PALETTE.light, 'surface'>;
const color = (mode: Mode, name: string): string => {
  if (name === 'white') return PALETTE[mode].surface;
  if (name in BRAND) return color(mode, BRAND[name as keyof typeof BRAND]);
  const [alias, step] = name.split('-');
  const scale = ({ gray: 'neutral', slate: 'neutral', blue: 'accent', indigo: 'accent', red: 'danger', green: 'ok', yellow: 'warn' } as Record<string, Scale>)[alias] ?? (alias as Scale);
  return PALETTE[mode][scale][S.indexOf(Number(step))];
};

// [text, background]: the pairs in components/ and App.tsx (brand-* are the app's own names for the Ledger scales).
const PAIRS: [string, string][] = [
  ...['brand-text', 'brand-text-light', 'gray-400', 'gray-500', 'gray-600', 'gray-700', 'slate-600', 'slate-800'].flatMap(t => [[t, 'white'], [t, 'brand-gray'], [t, 'gray-100']] as [string, string][]),
  ...['brand-green', 'brand-green-dark', 'brand-primary-dark', 'blue-700', 'blue-800', 'indigo-800'].flatMap(t => [[t, 'white'], [t, 'brand-gray'], [t, 'brand-green-light'], [t, 'blue-50']] as [string, string][]),
  ['white', 'brand-green'], ['white', 'brand-green-dark'], ['white', 'brand-primary-dark'], ['white', 'gray-600'], ['white', 'gray-700'],
  ...['red-600', 'red-700', 'red-800'].flatMap(t => [[t, 'white'], [t, 'red-50'], [t, 'red-100'], [t, 'brand-gray']] as [string, string][]),
  ...['green-700', 'green-800'].flatMap(t => [[t, 'white'], [t, 'green-100']] as [string, string][]),
  ...['yellow-800'].flatMap(t => [[t, 'white'], [t, 'yellow-100']] as [string, string][]),
];

describe('Ledger teal palette meets WCAG AA', () => {
  for (const mode of ['light', 'dark'] as Mode[]) {
    it(`${mode}: every text pair is at least 4.5:1`, () => {
      const failing = PAIRS.map(([t, b]) => [`${t} on ${b}`, ratio(color(mode, t), color(mode, b))] as const).filter(([, r]) => r < 4.5);
      expect(failing.map(([n, r]) => `${n} ${r.toFixed(2)}`)).toEqual([]);
    });
  }
  it('uses the Plastivize accent and the shared error colours from the Ledger table', () => {
    expect([PALETTE.light.accent[6], PALETTE.dark.accent[6]]).toEqual(['#0B7285', '#15CAEC']);
    expect([PALETTE.light.danger[6], PALETTE.dark.danger[6]]).toEqual(['#B42318', '#FF8A7A']);
    expect([PALETTE.light.neutral[0], PALETTE.light.surface, PALETTE.dark.neutral[0], PALETTE.dark.surface]).toEqual(['#F7F7F5', '#FFFFFF', '#111317', '#181B20']);
  });
  it('scripts/ledger_contrast.py passes (AA and distance from the error red)', () => {
    let out = '';
    try { out = execFileSync('python3', ['scripts/ledger_contrast.py'], { encoding: 'utf8' }); } catch (e) { out = String((e as { stdout?: string }).stdout ?? e); }
    expect(out).toContain('All pass.');
  });
});
