import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PATHS, TITLES, pageOf, titleOf } from '../services/pages';
import { APP_ROUTES } from '../cloudflare/routes.js';

const paths = Object.values(PATHS) as string[];

describe('routes', () => {
  it('the Worker serves exactly the screens the app has', () => {
    for (const path of paths) expect(APP_ROUTES.test(path), path).toBe(true);
    const workerPaths = String(APP_ROUTES.source).match(/\^\\\/\((.*)\)\\\/\?\$/)![1].split('|').map(p => `/${p}`);
    expect(workerPaths.sort()).toEqual([...paths].sort());
  });
  it('the sitemap lists the same screens, and robots.txt points to it', () => {
    const site = 'https://plastivize.nikshith.cv';
    const locs = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(site, ''));
    expect(locs.sort()).toEqual([...paths].sort());
    expect(readFileSync('public/robots.txt', 'utf8')).toContain(`Sitemap: ${site}/sitemap.xml`);
  });
  it('anything else is not a screen, including the old sign-in, profile and community pages', () => {
    for (const path of ['/admin', '/login', '/signup', '/profile', '/community', '/no-such-page', '/about/x', '/api/x']) {
      expect(APP_ROUTES.test(path), path).toBe(false);
      expect(pageOf(path)).toBeNull();
    }
  });
  it('a trailing slash opens the same screen', () => {
    expect(pageOf('/scan/')).toBe('scanner');
    expect(pageOf('/')).toBe('landing');
  });
  it('every screen has a title and a description', () => {
    for (const [title, description] of Object.values(TITLES)) expect(title.length * description.length).toBeGreaterThan(0);
    expect(titleOf('/')).toMatch(/^Plastivize: /);
    expect(titleOf('/scan')).toBe('Scan plastic · Plastivize');
    expect(titleOf('/admin')).toBe('Page not found · Plastivize');
  });
});
