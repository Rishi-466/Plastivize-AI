import { describe as suite, expect, it, beforeEach } from 'vitest';
import { classifyFeatures, describe, pool, scanPhoto, softmax, UnreadablePhotoError, type ResinHead } from '../services/classifier';
import { clearScanFeedback, countScanFeedback, exportScanFeedback, recordScanFeedback } from '../services/feedback';

// A tiny hand-made head: class k likes feature k.
const head: ResinHead = { dim: 3, labels: ['PET', 'HDPE', 'PS'], W: [[4, 0, 0], [0, 4, 0], [0, 0, 4]], b: [0, 0, 0], threshold: 0.6, version: 'test' };

suite('photo classifier', () => {
  it('pools CLS and the mean patch token', () => {
    expect(pool([1, 2, 10, 20, 30, 40], 3, 2)).toEqual([1, 2, 20, 30]);
  });

  it('softmax sums to one and survives huge scores', () => {
    const p = softmax({ ...head, W: [[1000, 0, 0], [0, 1000, 0], [0, 0, 1000]] }, [1, 0.5, 0]);
    expect(p.reduce((a, b) => a + b)).toBeCloseTo(1, 9);
    expect(p[0]).toBeCloseTo(1, 9);
  });

  it('is sure above the threshold and asks below it', () => {
    const sure = classifyFeatures(head, [1, 0, 0]);
    expect(sure.code).toBe('PET');
    expect(sure.sure).toBe(true);
    expect(sure.plasticType).toBe('PET (Polyethylene Terephthalate)');
    const unsure = classifyFeatures(head, [0.2, 0.15, 0.1]);
    expect(unsure.sure).toBe(false);
    expect(unsure.candidates.map(c => c.code)).toEqual(['PET', 'HDPE', 'PS']);
  });

  it('returns exactly the fields the scanner shows', () => {
    expect(Object.keys(describe('PP', 0.5)).sort()).toEqual(['carbonImpact', 'confidenceScore', 'decompositionTime', 'plasticType', 'recyclability']);
  });
});

suite('scan feedback', () => {
  beforeEach(() => clearScanFeedback());

  it('keeps features and answers, never the photo, and exports them for retraining', async () => {
    const scan = classifyFeatures(head, [0.2, 0.15, 0.1]);
    await recordScanFeedback(scan, 'HDPE');
    await recordScanFeedback(scan, 'PET');
    expect(await countScanFeedback()).toBe(2);
    const rows = JSON.parse(await exportScanFeedback());
    expect(rows[0]).toMatchObject({ predicted: 'PET', label: 'HDPE', confirmed: false, features: [0.2, 0.15, 0.1], modelVersion: 'test' });
    expect(rows[1].confirmed).toBe(true);
    expect(Object.keys(rows[0]).sort()).toEqual(['at', 'confidence', 'confirmed', 'features', 'id', 'label', 'modelVersion', 'predicted']);
  });

  it('says when the file is the problem, not the scanner', async () => {
    await expect(scanPhoto(new Blob(['not a photo']))).rejects.toBeInstanceOf(UnreadablePhotoError);
  });
});
