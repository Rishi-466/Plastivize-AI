import React from 'react';

/** Every error shows a warning icon with its words, never colour alone. */
export const ErrorText: React.FC<{ title?: string; className?: string; children: React.ReactNode }> = ({ title, className = '', children }) => (
  <div role="alert" className={`flex items-start gap-2 rounded-md bg-red-50 p-3 text-red-700 ${className}`}>
    <svg className="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    </svg>
    <div className="text-left">
      {title && <p className="font-bold">{title}</p>}
      <div>{children}</div>
    </div>
  </div>
);
