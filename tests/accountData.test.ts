import { describe, it, expect, beforeEach } from 'vitest';
import { loadGuestData, mergeUserData, STORAGE_KEY } from '../contexts/UserDataContext';
import { deleteAllData } from '../services/accountData';
import { recordScanFeedback, countScanFeedback } from '../services/feedback';
import type { UserData } from '../types';

class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

const person = (name: string, scans: number, extra: Partial<UserData> = {}): UserData => ({
  username: name,
  stats: { itemsScanned: scans, ecoPoints: scans * 10, co2Saved: scans * 0.1 },
  unlockedAchievements: ['scan1'], unlockedMarketplaceItems: [],
  scanHistory: Array.from({ length: scans }, (_, i) => ({ date: `2026-0${i + 1}-01`, plasticType: 'PET', co2Saved: 0.1, ecoPoints: 10 })),
  activityLog: [], ...extra,
});

describe('guest data (no accounts)', () => {
  let s: MemoryStorage;
  beforeEach(() => { s = new MemoryStorage(); });

  it('an empty browser starts with nothing saved', () => {
    expect(loadGuestData(s).stats).toEqual({ itemsScanned: 0, co2Saved: 0, ecoPoints: 0 });
    expect(s.length).toBe(0);
  });

  it('progress from the old demo sign-in is merged into the guest record, not lost', () => {
    s.setItem(STORAGE_KEY, JSON.stringify(person('Ana', 2)));
    s.setItem(`${STORAGE_KEY}:Ben`, JSON.stringify(person('Ben', 3, { unlockedMarketplaceItems: ['item_planter'] })));
    s.setItem('plastivize_language', 'hi');
    const d = loadGuestData(s);
    expect(d.username).toBeNull();
    expect(d.stats).toMatchObject({ itemsScanned: 5, ecoPoints: 50 });
    expect(d.scanHistory).toHaveLength(5);
    expect(d.unlockedAchievements).toEqual(['scan1']);
    expect(d.unlockedMarketplaceItems).toEqual(['item_planter']);
    expect(s.getItem(`${STORAGE_KEY}:Ben`)).toBeNull();
    expect(JSON.parse(s.getItem(STORAGE_KEY)!).stats.itemsScanned).toBe(5);
    expect(s.getItem('plastivize_language')).toBe('hi');
  });

  it('a broken saved copy is skipped', () => {
    s.setItem(`${STORAGE_KEY}:x`, '{not json');
    expect(loadGuestData(s).stats.itemsScanned).toBe(0);
    expect(mergeUserData([])).toBe(mergeUserData([]));
  });

  it('"Delete everything" removes every Plastivize key and the scan answers, and nothing else', async () => {
    s.setItem(STORAGE_KEY, JSON.stringify(person('Ana', 1)));
    s.setItem('plastivize_theme', 'dark');
    s.setItem('other_site', 'keep');
    await recordScanFeedback({ code: 'PET', confidenceScore: 0.9, features: [1, 2], modelVersion: 't' }, 'PP');
    expect(await countScanFeedback()).toBeGreaterThan(0);
    await deleteAllData(s);
    expect([s.getItem(STORAGE_KEY), s.getItem('plastivize_theme'), s.getItem('other_site')]).toEqual([null, null, 'keep']);
    expect(await countScanFeedback()).toBe(0);
  });
});
