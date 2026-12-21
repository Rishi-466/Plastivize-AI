import { test, expect } from '@playwright/test';

// Without WebGL the 3D globe can't be drawn; the page must still open and searching must still work.
// The flags are Chromium flags: other browsers skip before any browser is started.
test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium flags');
test.use({ launchOptions: { args: ['--disable-webgl', '--disable-3d-apis'] } });

test('globe page works without WebGL', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://geocoding-api.open-meteo.com/**', r => r.abort()); // offline place list is enough here
  await page.goto('/globe');
  await expect(page.getByRole('status').filter({ hasText: "can't draw the 3D globe" })).toBeVisible();
  await page.getByRole('textbox', { name: 'Search a location' }).fill('Delhi');
  await page.getByRole('button', { name: 'Search location' }).click();
  await expect(page.getByRole('heading', { name: /Delhi/ }).first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});
