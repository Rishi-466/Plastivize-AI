// The app's IndexedDB database (Dexie). Everything here stays in this browser.
//   v1 scans: photo scan feedback (services/feedback.ts)
import Dexie, { type Table } from 'dexie';
import type { ResinCode } from '../data/resins';

export interface ScanFeedback {
  id?: number;
  at: string;               // ISO time
  predicted: ResinCode;     // what the app suggested first
  confidence: number;       // the app's top probability, 0-1 (kept for retraining, never shown)
  label: ResinCode;         // what the person said it is
  confirmed: boolean;       // true when the person agreed with the suggestion
  features: number[];       // the photo's 768 image features (not the photo itself)
  modelVersion: string;
}

class PlastivizeDB extends Dexie {
  scans!: Table<ScanFeedback, number>;
  constructor() {
    super('plastivize');
    this.version(1).stores({ scans: '++id, at' });
  }
}

export const db = new PlastivizeDB();
