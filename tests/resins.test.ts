import { describe, expect, it } from 'vitest';
import { carbonImpact, co2SavedPerItemKg, productionKgCo2ePerKg, recyclingSavingKgPerKg, resinLabel, RESINS, RESIN_CODES, toResinCode } from '../data/resins';

describe('resin facts', () => {
  it('WARM factors convert from short tons to kg per kg', () => {
    expect(productionKgCo2ePerKg('PET')).toBeCloseTo(2.17 / 0.90718474, 6);
    expect(recyclingSavingKgPerKg('PET')).toBeCloseTo(1.06 / 0.90718474, 6);
    expect(recyclingSavingKgPerKg('PS')).toBeNull(); // WARM has no PS recycling pathway
    expect(recyclingSavingKgPerKg('Other')).toBeNull();
  });

  it('CO2 saved per scanned item uses published weights, zero where no figure exists', () => {
    expect(co2SavedPerItemKg('PET')).toBeCloseTo(0.00925 * 1.06 / 0.90718474, 8);
    expect(co2SavedPerItemKg('PP')).toBeCloseTo(0.0315 * 0.81 / 0.90718474, 8);
    expect(co2SavedPerItemKg('LDPE')).toBe(0);
    expect(co2SavedPerItemKg('Other')).toBe(0);
  });

  it('carbon line quotes the computed numbers', () => {
    expect(carbonImpact('PET')).toBe('Making 1 kg of new PET releases about 2.4 kg of CO₂e. Recycling 1 kg instead of landfilling it saves about 1.2 kg.');
    expect(carbonImpact('PS')).toMatch(/about 2\.8 kg of CO₂e\. Reuse saves the most\./);
  });

  it('labels start with the code the dashboard counts', () => {
    for (const c of RESIN_CODES) expect(resinLabel(c).split(' ')[0].replace('(', '')).toBe(c);
  });

  it('reads codes, numbers and names', () => {
    expect(toResinCode('PETE')).toBe('PET');
    expect(toResinCode('#2')).toBe('HDPE');
    expect(toResinCode('HDPE (High-Density Polyethylene)')).toBe('HDPE');
    expect(toResinCode('Polypropylene')).toBe('PP');
    expect(toResinCode('styrofoam cup')).toBe('PS');
    expect(toResinCode('7')).toBe('Other');
    expect(toResinCode('banana')).toBeNull();
    expect(Object.keys(RESINS)).toEqual(RESIN_CODES);
  });
});
