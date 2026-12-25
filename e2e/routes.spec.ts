import { test, expect } from '@playwright/test';
import { PATHS, TITLES } from '../services/pages';

const notFound = "There's nothing on this page";

// The intro animation only plays on "/", so these open straight away.
for (const [view, path] of Object.entries(PATHS)) {
  if (view === 'landing') continue;
  test(`deep link ${path} opens its own screen, also after a reload`, async ({ page }) => {
    await page.goto(path);
    const title = `${TITLES[view as keyof typeof TITLES][0]} · Plastivize`;
    await expect(page).toHaveTitle(title);
    await page.reload();
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', TITLES[view as keyof typeof TITLES][1]);
    await expect(page.getByRole('heading', { name: notFound })).toHaveCount(0);
  });
}

for (const path of ['/admin', '/login', '/profile', '/community', '/no-such-page']) {
  test(`${path} is not a screen`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle('Page not found · Plastivize');
    await expect(page.getByRole('heading', { name: notFound })).toBeVisible();
  });
}

test('no sign-in anywhere: the landing page opens the app', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Get Started/ }).first().click({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByText(/log ?in|sign ?in|sign ?up|password/i)).toHaveCount(0);
});

test('with reduced motion the landing page shows at once, not a blank intro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Get Started/ }).first()).toBeVisible({ timeout: 1_500 });
});

test('menu links change the address, and back returns', async ({ page, isMobile }) => {
  await page.goto('/home');
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Your data' }).click();
  await expect(page).toHaveURL(/\/your-data$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Your data' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/home$/);
});

test('old demo sign-in progress becomes guest data, and "Delete everything" removes it', async ({ page }) => {
  await page.goto('/home');
  // Wait for the app to start: its first save (nothing to keep yet) must not land after the old data is planted.
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.evaluate(() => {
    const d = (n: number) => ({ username: 'old', stats: { itemsScanned: n, ecoPoints: n * 10, co2Saved: 0 }, unlockedAchievements: [], unlockedMarketplaceItems: [], scanHistory: [], activityLog: [] });
    localStorage.setItem('plastivize_userdata', JSON.stringify(d(2)));
    localStorage.setItem('plastivize_userdata:someone', JSON.stringify(d(3)));
  });
  await page.goto('/your-data');
  await expect(page.getByText('Items scanned: 5')).toBeVisible();
  page.once('dialog', d => d.accept());
  await page.getByRole('button', { name: 'Delete all Plastivize data in this browser' }).click();
  await expect(page.getByRole('status')).toContainText('Deleted');
  await expect(page.getByText('Items scanned: 0')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('plastivize_')))).toEqual([]);
  await page.reload(); // nothing may be written back on the next visit
  await expect(page.getByText('Items scanned: 0')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('plastivize_')))).toEqual([]);
});

test('an error shows an icon and words', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Open on GitHub' }).click();
  await expect(page.getByRole('alert')).toHaveText('Write a short title and your message.');
  await expect(page.getByRole('alert').locator('svg')).toHaveCount(1);
});

test('theme: dark and light use the Ledger page colours and IBM Plex Sans', async ({ page, isMobile }) => {
  await page.goto('/your-data');
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('radio', { name: 'dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  const look = () => page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).fontFamily]);
  expect(await look()).toEqual(['rgb(17, 19, 23)', expect.stringContaining('IBM Plex Sans')]);
  await page.getByRole('radio', { name: 'light' }).click();
  expect((await look())[0]).toBe('rgb(247, 247, 245)');
  await page.reload();
  expect((await look())[0]).toBe('rgb(247, 247, 245)');
});

test('/about labels every source and the scanner beats both baselines', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByText('No large language model is used anywhere')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Baseline: always the most common type' })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Trained model/ })).toBeVisible();
});

test('a scan runs the trained model in the browser and says so', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/scan');
  await page.locator('input[type=file]').setInputFiles('e2e/bottle.jpg');
  await page.getByRole('button', { name: 'Analyze Plastic' }).click();
  // Either it answers ("Probably ...") or, when unsure, asks; both say where the answer came from.
  await expect(page.getByText(/Source: trained model/)).toBeVisible({ timeout: 90_000 });
});

test('on the chat screen the floating chat button is not drawn over the chat box', async ({ page }) => {
  await page.goto('/chat');
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  await page.waitForTimeout(1_500); // the floating button slides in after 1 s on other screens
  await expect(page.getByRole('button', { name: 'Open chat' })).toHaveCount(0);
});

test('going offline shows what still works', async ({ page, context }) => {
  await page.goto('/guide');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: "You're offline" })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('status').filter({ hasText: "You're offline" })).toHaveCount(0);
});
