import React from 'react';
import type { View } from '../services/pages';

/** Any address that isn't a screen. The Worker answers these with a 404 status too (cloudflare/worker.js). */
const NotFound: React.FC<{ navigateTo: (view: View) => void }> = ({ navigateTo }) => (
  <div className="mx-auto max-w-md py-16 text-center">
    <p className="font-mono text-sm text-brand-text-light">404</p>
    <h1 className="mt-2 text-3xl font-bold text-brand-text">There's nothing on this page</h1>
    <p className="mt-3 text-brand-text-light">The address may be mistyped, or the page has moved. Plastivize has no sign-in or admin pages.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <button onClick={() => navigateTo('home')} className="rounded-md bg-brand-green px-4 py-2 font-semibold text-white hover:bg-brand-green-dark">Go to Plastivize</button>
      <button onClick={() => navigateTo('scanner')} className="rounded-md bg-gray-100 px-4 py-2 font-semibold text-gray-800 hover:bg-gray-200">Scan plastic</button>
    </div>
  </div>
);

export default NotFound;
