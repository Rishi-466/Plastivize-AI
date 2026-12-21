// Security headers for every response (written into _headers and used by worker.js). See SECURITY.md.
import { createHash } from 'node:crypto';

/** Security headers for every response. The only inline script (the theme, in index.html) is allowed by its hash;
 * transformers.js needs 'wasm-unsafe-eval' and loads its runtime as a blob: module; the one outside call is the Open-Meteo place search. Inline <style> is not allowed; style attributes are. */
export const GLOBE_STYLES = [
  'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
  'sha256-9xjtvxMT1ApHlgn9ohbh2FNfvK5Tqtzy94BjfXBeMSY=',
  'sha256-yfc2FhpkFR0EAy3T+zDsaAFGXSP9B3ELNvaJKDzNhkk=',
  'sha256-GRFgt45UbKYCV14/Fqy6H9EB3zlAwSnH4xbsYt03Q6M=',
];

/** Hashes every inline script (any case, any attributes) in the built page; scripts with src are 'self'. */
export function securityHeaders(page) {
  const hashes = [...page.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' blob: ${hashes.join(' ')}`.trim(),
    // The globe's libraries (globe.gl, three-render-objects, float-tooltip) add three small <style> elements (plus an empty
    // one first). Their hashes; e2e/csp.spec.ts fails if an update changes them.
    `style-src 'self' ${GLOBE_STYLES.map(h => `'${h}'`).join(' ')}`,
    "style-src-attr 'unsafe-inline'", // React and the chart and globe libraries set style="" attributes; no inline <style>
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self' data:",
    "connect-src 'self' data: blob: https://geocoding-api.open-meteo.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "manifest-src 'self'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=31536000',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
}
