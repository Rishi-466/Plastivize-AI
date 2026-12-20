// "Delete everything" on the Your data page: every localStorage key Plastivize uses (progress, language, theme, and
// the old demo sign-in copies) and the IndexedDB table of scan answers.
import { clearScanFeedback } from './feedback';

export const LOCAL_KEY_PREFIX = 'plastivize_';

export async function deleteAllData(storage: Storage = localStorage): Promise<void> {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter(k => k.startsWith(LOCAL_KEY_PREFIX));
  keys.forEach(k => storage.removeItem(k));
  await clearScanFeedback();
}
