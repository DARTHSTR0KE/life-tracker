import { defineConfig } from '@playwright/test';

// Screenshots, scenes and secrets in a real browser: 390×844 and wide, all three themes.
// Run: npm run test:visual   ·   Update baselines after an intended change: npm run test:visual -- --update-snapshots
export default defineConfig({
  testDir: 'e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5199',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
    trace: 'off',
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --port 5199 --strictPort --bypass-lock',
    url: 'http://localhost:5199',
    reuseExistingServer: !process.env.CI,
    // No real database: only so that the app offers to sign in, on every machine alike.
    env: { VITE_SUPABASE_URL: 'http://localhost:9', VITE_SUPABASE_ANON_KEY: 'nobody' },
  },
});
