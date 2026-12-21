import React, { useEffect, useState } from 'react';

/** Says plainly what still works when the connection drops. */
const OfflineNotice: React.FC = () => {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false), off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (!offline) return null;
  return (
    <p role="status" className="fixed bottom-0 inset-x-0 z-50 bg-gray-900 px-4 py-2 text-center text-sm text-white">
      You're offline. Scanning (after your first scan), chat, guides and your data still work. Place search and links need the internet.
    </p>
  );
};

export default OfflineNotice;
