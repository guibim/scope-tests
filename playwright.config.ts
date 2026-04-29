import { defineConfig, devices } from '@playwright/test'

/**
 * Scope — E2E Test Suite
 * Portfolio repository: github.com/guibim/scope-playwright
 *
 * The app under test runs separately. Point BASE_URL to any
 * deployed instance (Vercel, staging, local) before running.
 *
 * All tests intercept Supabase network requests via page.route()
 * — zero reads or writes to the production database.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],

  use: {
    /**
     * Set BASE_URL before running:
     *   BASE_URL=https://your-app.vercel.app npx playwright test
     *
     * Falls back to localhost for local development.
     */
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },

  timeout: 30_000,
  expect: {
    timeout: 8_000,
  },

  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: ['**/mobile.spec.ts'],
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 14 Pro'] },
      testMatch: ['**/mobile.spec.ts'],
    },
  ],
})
