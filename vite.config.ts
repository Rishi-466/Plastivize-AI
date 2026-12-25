import path from 'path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_ROUTES } from './cloudflare/routes.js';

export default defineConfig({
  server: {
    port: 3000,
    host: '127.0.0.1', // this computer only; use `bun run dev --host` to open it on a phone
  },
  plugins: [
    react(),
    // Offline use: the app, fonts, globe textures, bundled data and the chat model are stored on the first visit;
    // the photo model (24 MB), the speech model (41 MB) and the welcome video are stored the first time they are used.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer', // a plain <script> in <head> blocked the first paint (Lighthouse render-blocking)
      manifest: {
        name: 'PLASTIVIZE',
        short_name: 'Plastivize',
        description: 'Identify plastics from a photo, learn how to recycle and reuse them, and earn Eco-Points.',
        start_url: './', scope: './', display: 'standalone', background_color: '#F7F7F5', theme_color: '#0B7285',
        icons: [{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,mjs,css,woff2,svg,wasm}', 'img/*', 'data/*', 'models/minilm/**/*', 'models/note-vectors.json', 'models/resin-head.json'],
        globIgnores: ['models/dinov2-small/**', 'models/whisper-tiny/**'],
        // Files (sitemap.xml, a missing .js) and /api/ are never answered with the app's page.
        navigateFallbackDenylist: [/\.[^/]*$/, /^\/api\//],
        // Only the app's own screens: an unknown address goes to the network and gets the Worker's real 404.
        navigateFallbackAllowlist: [APP_ROUTES],
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/models/dinov2-small/'),
            handler: 'CacheFirst',
            options: { cacheName: 'photo-model', expiration: { maxEntries: 10 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/models/whisper-tiny/'),
            handler: 'CacheFirst',
            options: { cacheName: 'speech-model', expiration: { maxEntries: 20 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/video/'),
            handler: 'CacheFirst',
            options: { cacheName: 'welcome-video', rangeRequests: true, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  // transformers.js loads its WASM runtime from the bundle (see services/runtime.ts).
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**'],
    setupFiles: ['tests/setup.ts'],
    testTimeout: 60000,
    // In coverage/, because Playwright empties test-results/ when it starts.
    reporters: process.env.CI ? ['default', ['junit', { outputFile: 'coverage/unit-junit.xml' }]] : ['default'],
    // Line coverage of the logic files (services/, data/, lib/, the Worker); screens are covered by the e2e tests.
    coverage: { provider: 'v8', include: ['services/**', 'data/**', 'lib/**', 'cloudflare/**/*.{js,mjs}'], reporter: ['text-summary', 'json-summary'] },
  },
});
