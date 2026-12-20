import React from 'react';

/** Where a result came from: a trained model, written notes (rules), a formula or published data. Never an LLM. */
export const SourceTag: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <p className={`text-xs text-brand-text-light ${className}`}>
    <span className="font-semibold text-brand-text">Source:</span> {children}
  </p>
);
