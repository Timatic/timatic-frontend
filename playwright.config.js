import { defineConfig, devices } from '@playwright/test'

const PORT = 3123
const isCI = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    testIdAttribute: 'data-test',
    locale: 'en-US',
    timezoneId: 'Europe/Amsterdam',
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: isCI ? 'chrome' : undefined } }
  ],
  webServer: {
    command: isCI ? `npm run build && npx nuxt preview --port ${PORT}` : `npx nuxt dev --port ${PORT}`,
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: false,
    timeout: 180_000
  }
})
