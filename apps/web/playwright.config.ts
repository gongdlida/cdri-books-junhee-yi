import { defineConfig, devices } from '@playwright/test'

// 개발 서버(3000)와 겹치지 않게 한다.
const baseURL = 'http://localhost:3100'

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: { command: 'pnpm run start --port 3100', url: baseURL },
})
