import { test, expect } from '@playwright/test';

// Screenshots of key screens compared with the committed ones (e2e/visual.spec.ts-snapshots, made on Linux in the
// Playwright Docker image, the same as CI). Update after a deliberate change:
//   docker run --rm -v "$PWD:/w" -w /w mcr.microsoft.com/playwright:v1.66.0-noble sh -c "npm ci && npx vite build && npx playwright test visual --update-snapshots"
test.use({ reducedMotion: 'reduce' });

const SCREENS = ['/home', '/scan', '/guide', '/about', '/your-data'];

for (const path of SCREENS) {
  test(`looks the same: ${path}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop' && info.project.name !== 'mobile', 'Chromium projects only');
    test.skip(process.platform !== 'linux', 'baselines are Linux screenshots');
    await page.goto(path);
    await expect(page.locator('h1, h2').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`${path.slice(1)}.png`, { fullPage: false, maxDiffPixelRatio: 0.01, animations: 'disabled' });
  });
}
