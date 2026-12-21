import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { securityHeaders } from '../cloudflare/headers.mjs';

// The live site's headers (cloudflare/headers.mjs) on the built pages: no screen may break the Content Security Policy.
const headers = securityHeaders(readFileSync('dist/index.html', 'utf8'));

test('no screen breaks the Content Security Policy', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'one engine is enough; WebKit and Firefox read the same policy');
  test.setTimeout(120_000);
  const violations: string[] = [];
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => console.error(`CSP ${e.violatedDirective} ${e.blockedURI} ${e.sample}`)));
  page.on('console', m => { if (m.text().startsWith('CSP ')) violations.push(`${page.url()} ${m.text()}`); });
  await page.route(/^http:/, async route => {
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: route.request().resourceType() === 'document' ? { ...res.headers(), ...headers } : res.headers() });
  });
  for (const path of ['/', '/home', '/scan', '/dashboard', '/calculator', '/chat', '/globe', '/guide', '/materials', '/marketplace', '/about', '/contact', '/your-data']) {
    await page.goto(path);
    await page.waitForTimeout(path === '/' ? 6_000 : path === '/globe' ? 4_000 : 1_000);
  }
  await page.goto('/scan');
  await page.locator('input[type=file]').setInputFiles('e2e/bottle.jpg');
  await page.getByRole('button', { name: /analy[sz]e/i }).click();
  await expect(page.getByText(/Analysis Results|not completely sure/).first()).toBeVisible({ timeout: 90_000 });
  expect(violations).toEqual([]);
});
