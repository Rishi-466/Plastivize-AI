import { defineConfig, devices } from '@playwright/test';

// End-to-end tests against the production build (vite preview). Vite preview answers every path with the app, so
// HTTP status codes (404 for unknown addresses) are checked on the live Worker instead (readme, "Checks").
// Firefox does not start on the maintainer's Mac, so CI (ubuntu) runs it: `npx playwright test --project=firefox`.
const PORT = 4319;

export default defineConfig({
  testDir: 'e2e',
  retries: 0, // a flaky test should fail loudly, not pass on a second try
  timeout: 90_000,
  reporter: process.env.CI ? [['list'], ['junit', { outputFile: 'test-results/e2e-junit.xml' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: { command: `npx vite preview --port ${PORT} --strictPort --host 127.0.0.1`, url: `http://127.0.0.1:${PORT}/home`, reuseExistingServer: !process.env.CI },
});
