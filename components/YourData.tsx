import React, { useEffect, useState } from 'react';
import Card from './common/Card';
import ViewHeader from './common/ViewHeader';
import { ErrorText } from './common/ErrorText';
import { useUserData } from '../contexts/UserDataContext';
import { countScanFeedback, exportScanFeedback } from '../services/feedback';
import { deleteAllData } from '../services/accountData';

const download = (name: string, text: string) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

/** Everything Plastivize keeps in this browser, a download, and one button to delete it. Replaces the old demo profile. */
const YourData: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { userData, resetUserData } = useUserData();
  const [answers, setAnswers] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'deleted' | 'failed'>('idle');
  useEffect(() => { countScanFeedback().then(setAnswers, () => setAnswers(0)); }, [state]);
  const { stats } = userData;

  const remove = async () => {
    if (!confirm('Delete everything Plastivize keeps in this browser? This cannot be undone.')) return;
    try {
      await deleteAllData();
      resetUserData();
      setState('deleted');
    } catch (e) {
      console.error('Could not delete everything:', e);
      setState('failed');
    }
  };

  const num = 'font-mono';
  return (
    <div>
      <ViewHeader title="Your data" onBack={onBack} />
      <div className="max-w-3xl mx-auto space-y-6 text-brand-text-light">
        <p>Plastivize has no accounts and no server of its own. What it keeps is stored only in this browser, and belongs to whoever uses it.</p>
        <Card>
          <h2 className="text-lg font-bold text-brand-text">Kept in this browser</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li>Items scanned: <span className={num}>{stats.itemsScanned}</span>, with the date and plastic type of each scan</li>
            <li>Eco-Points: <span className={num}>{stats.ecoPoints}</span> and badges: <span className={num}>{userData.unlockedAchievements.length}</span> (for fun, worth nothing outside this app)</li>
            <li>Estimated CO₂ saved: <span className={num}>{stats.co2Saved.toFixed(2)}</span> kg (an estimate per scan, not a measurement)</li>
            <li>Unlocked reward pictures: <span className={num}>{userData.unlockedMarketplaceItems.length}</span></li>
            <li>Your answers when you told the scanner the real type: <span className={num}>{answers ?? '…'}</span> (768 numbers per photo, never the photo)</li>
            <li>Your language and theme</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={() => download('plastivize-progress.json', JSON.stringify(userData, null, 1))} className="rounded-md bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200">
              Download my progress (JSON)
            </button>
            {!!answers && (
              <button onClick={async () => download('plastivize-scan-feedback.json', await exportScanFeedback())} className="rounded-md bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200">
                Download my scan answers (JSON)
              </button>
            )}
          </div>
          <p className="mt-3 text-sm">The scan answers file can be used to retrain the scanner: <code className="font-mono text-xs">ml/train.py --feedback plastivize-scan-feedback.json</code>.</p>
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-brand-text">What leaves your device</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li>Photos are read in your browser and never uploaded.</li>
            <li>A place name you type on the globe goes to Open-Meteo to find it on the map.</li>
            <li>Nothing from voice input: your words are turned into text by a speech model (Whisper tiny) in your browser, and the recording is not kept.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="text-lg font-bold text-brand-text">Delete everything</h2>
          <p className="mt-2">Removes all of the above from this browser. Nothing is stored anywhere else.</p>
          <button onClick={remove} className="mt-4 rounded-md border border-red-700 px-4 py-2 font-semibold text-red-700 hover:bg-red-50">
            Delete all Plastivize data in this browser
          </button>
          {state === 'deleted' && <p role="status" className="mt-3 font-medium text-brand-text">Deleted. Plastivize keeps nothing in this browser now.</p>}
          {state === 'failed' && <ErrorText className="mt-3">Some data could not be deleted. Clear this site's data in your browser settings.</ErrorText>}
        </Card>
      </div>
    </div>
  );
};

export default YourData;
