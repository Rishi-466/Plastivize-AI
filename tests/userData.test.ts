import { describe, expect, it } from 'vitest';
import { correctLastScan } from '../contexts/UserDataContext';
import { co2SavedPerItemKg } from '../data/resins';
import type { UserData } from '../types';

const data: UserData = {
  username: 'A',
  stats: { itemsScanned: 2, ecoPoints: 20, co2Saved: 2 * co2SavedPerItemKg('PET') },
  unlockedAchievements: ['scan1'],
  unlockedMarketplaceItems: [],
  scanHistory: ['1', '2'].map(d => ({ date: d, plasticType: 'PET', co2Saved: co2SavedPerItemKg('PET'), ecoPoints: 10 })),
  activityLog: [
    { type: 'achievement', date: '2', title: 'Achievement Unlocked!', description: '' },
    { type: 'scan', date: '2', title: 'Scanned a PET item', description: '' },
    { type: 'scan', date: '1', title: 'Scanned a PET item', description: '' },
  ],
};

describe('correcting a scan', () => {
  it('changes only the last scan and its share of the CO2 total', () => {
    const d = correctLastScan(data, 'PP (Polypropylene)');
    expect(d.scanHistory.map(s => s.plasticType)).toEqual(['PET', 'PP']);
    expect(d.stats.co2Saved).toBeCloseTo(co2SavedPerItemKg('PET') + co2SavedPerItemKg('PP'), 10);
    expect(d.stats).toMatchObject({ itemsScanned: 2, ecoPoints: 20 });
    expect(d.activityLog.map(a => a.title)).toEqual(['Achievement Unlocked!', 'Scanned a PP item', 'Scanned a PET item']);
    expect(correctLastScan({ ...data, scanHistory: [] }, 'PP').stats).toBe(data.stats);
  });
});
