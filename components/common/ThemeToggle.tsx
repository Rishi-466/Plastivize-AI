import React, { useEffect, useState } from 'react';

type Choice = 'system' | 'light' | 'dark';
const KEY = 'plastivize_theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

/** Light or dark follows the device unless you pick one; the choice is kept in this browser. */
export function applyTheme(choice: Choice = (localStorage.getItem(KEY) as Choice) || 'system') {
  const dark = choice === 'dark' || (choice === 'system' && media().matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111317' : '#F7F7F5');
}

/** Auto / Light / Dark. `onDark` is for the landing header drawn over the video. */
export const ThemeToggle: React.FC<{ compact?: boolean; onDark?: boolean }> = ({ compact, onDark }) => {
  const [choice, setChoice] = useState<Choice>(() => (localStorage.getItem(KEY) as Choice) || 'system');
  useEffect(() => {
    if (choice === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, choice);
    applyTheme(choice);
    if (choice !== 'system') return;
    const m = media(), on = () => applyTheme('system');
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [choice]);

  return (
    <div className={compact ? '' : 'px-3'}>
      {!compact && <span id="theme-label" className="text-xs font-semibold uppercase tracking-wider text-gray-500">Theme</span>}
      <div role="radiogroup" aria-label="Theme" className={`${compact ? '' : 'mt-2'} grid grid-cols-3 gap-1 rounded-md p-1 ${onDark ? 'bg-snow/10' : 'bg-gray-100'}`}>
        {(['system', 'light', 'dark'] as Choice[]).map(c => (
          <button key={c} role="radio" aria-checked={choice === c} onClick={() => setChoice(c)}
            className={`rounded px-2 py-1 text-xs font-semibold capitalize ${choice === c
              ? (onDark ? 'bg-snow text-black' : 'bg-white text-gray-900 shadow-sm')
              : (onDark ? 'text-snow hover:bg-snow/10' : 'text-gray-700 hover:text-gray-900')}`}>
            {c === 'system' ? 'Auto' : c}
          </button>
        ))}
      </div>
    </div>
  );
};
