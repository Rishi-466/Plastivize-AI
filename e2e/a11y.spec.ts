import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { PATHS } from '../services/pages';

// axe on every screen, light and dark: no serious or critical issues. Reduced motion, so fade-ins don't count as
// low contrast halfway through.
test.use({ reducedMotion: 'reduce' });

for (const scheme of ['light', 'dark'] as const) {
  for (const [view, path] of Object.entries(PATHS)) {
    if (view === 'landing' || view === 'globe') continue; // landing has the 5 s intro first; globe is checked below
    test(`axe ${scheme}: ${path}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path);
      await expect(page.locator('h1, h2').first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    });
  }
}

test('axe: landing page after the intro, and the globe controls', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Get Started/ }).first()).toBeVisible({ timeout: 15_000 });
  let { violations } = await new AxeBuilder({ page }).exclude('video').analyze();
  expect(violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  await page.goto('/globe');
  await expect(page.getByRole('textbox', { name: 'Search a location' })).toBeVisible();
  ({ violations } = await new AxeBuilder({ page }).exclude('canvas').analyze());
  expect(violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});

test('headings do not skip levels on the home screen', async ({ page }) => {
  await page.goto('/home');
  await expect(page.locator('h1')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withRules(['heading-order']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});
