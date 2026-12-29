import { defineConfig, devices } from '@playwright/test'

// 개발 서버(3000)와 겹치지 않게 한다.
const baseURL = 'http://localhost:3100'

// CI가 main에서 세 브라우저를 하나씩 정해 실행한다.
const browser = process.env.E2E_BROWSER ?? 'chromium'

const PROJECTS = [
  { name: 'chromium', use: devices['Desktop Chrome'] },
  { name: 'firefox', use: devices['Desktop Firefox'] },
  // 색과 크기를 1배 화면의 픽셀로 재는 테스트가 있다.
  { name: 'webkit', use: { ...devices['Desktop Safari'], deviceScaleFactor: 1 } },
]

export default defineConfig({
  testDir: './tests/e2e',
  // 켜지 않으면 CI에서 파일 단위로만 나뉘어 한 묶음에 몰린다.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, trace: 'retain-on-failure' },
  projects: PROJECTS.filter(({ name }) => name === browser),
  webServer: { command: 'pnpm run start --port 3100', url: baseURL },
})
