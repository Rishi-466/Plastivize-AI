import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { securityHeaders } from '../cloudflare/headers.mjs';

const inline = "document.documentElement.classList.add('dark')";
const h = securityHeaders(`<head><script>${inline}</script><script type="module" src="/assets/a.js"></script></head>`);
const csp: string = h['Content-Security-Policy'];

describe('security headers', () => {
  it('allow the inline theme script by its hash only', () => {
    const hash = createHash('sha256').update(inline).digest('base64');
    expect(csp).toContain(`'sha256-${hash}'`);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
  });
  it('hash inline scripts written in any case or with attributes, and never scripts with src', () => {
    const other = securityHeaders('<SCRIPT type="text/javascript">a()</SCRIPT ><script src="/x.js"></script>')['Content-Security-Policy'];
    expect(other).toContain(`'sha256-${createHash('sha256').update('a()').digest('base64')}'`);
    expect(other.match(/'sha256-/g)?.length).toBe(1 + 4); // a() plus the four globe styles
  });
  it('forbid framing, plugins and other origins except the place search', () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toMatch(/connect-src 'self' data: blob: https:\/\/geocoding-api\.open-meteo\.com(;|$)/);
    expect(h['X-Frame-Options']).toBe('DENY');
  });
  it('include the rest of the baseline', () => {
    for (const k of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Cross-Origin-Resource-Policy']) expect(h[k]).toBeTruthy();
    expect(h['Permissions-Policy']).toContain('geolocation=()');
  });
});

describe('styles', () => {
  it('allow style attributes but no inline <style> elements', () => {
    expect(csp).toMatch(/style-src 'self'( 'sha256-[^']+')*;/);
    expect(csp).not.toMatch(/style-src [^;]*'unsafe-inline'/);
    expect(csp).toContain("style-src-attr 'unsafe-inline'");
  });
});
