// Scan feedback, stored on this device. When the scanner is unsure, the person picks the plastic type; after any
// scan they can also correct it. We keep the photo's image features (not the photo), what the app suggested and
// what the person chose. "Download my scan feedback" on the Profile page exports them as JSON for retraining:
//   ml/.venv/bin/python ml/train.py --feedback plastivize-scan-feedback.json
import { db, type ScanFeedback } from './db';
import type { ResinCode } from '../data/resins';

export type { ScanFeedback };

export async function recordScanFeedback(scan: { code: ResinCode; confidenceScore: number; features: number[]; modelVersion: string }, label: ResinCode): Promise<void> {
  await db.scans.add({ at: new Date().toISOString(), predicted: scan.code, confidence: scan.confidenceScore, label, confirmed: label === scan.code, features: scan.features, modelVersion: scan.modelVersion });
}

export const getScanFeedback = () => db.scans.toArray();
export const countScanFeedback = () => db.scans.count();
export const clearScanFeedback = () => db.scans.clear();

export async function exportScanFeedback(): Promise<string> {
  return JSON.stringify(await getScanFeedback());
}
