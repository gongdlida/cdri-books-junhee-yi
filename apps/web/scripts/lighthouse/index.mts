// 배포용으로 빌드한 앱을 더미 Kakao로 실행하고 Lighthouse로 잰다. `pnpm lighthouse`로 실행한다.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

import { chromium } from '@playwright/test'
import { desktopConfig, startFlow } from 'lighthouse'
import { launch } from 'puppeteer-core'
import type { Browser } from 'puppeteer-core'

import { COVER_BROWSER_ARGS, startCoverServer } from './cover-server.mts'
import { getFirstTitle } from './kakao-books.mts'
import { createSummary } from './summary.mts'

const APP_FOLDER = join(import.meta.dirname, '../..')
const REPORT_FOLDER = join(APP_FOLDER, 'lighthouse-report')
// 개발 서버(3000), 화면 테스트(3100)와 겹치지 않게 한다.
const PORT = 3190
const BASE_URL = `http://localhost:${PORT}`
const RUN_COUNT = 5

const DEVICES = [
  { id: 'mobile', label: '모바일', config: undefined },
  { id: 'desktop', label: '데스크톱', config: desktopConfig },
]

const isResponding = () =>
  fetch(BASE_URL).then(
    () => true,
    () => false,
  )

const startApp = async () => {
  // 다른 프로그램의 화면을 재지 않게 먼저 확인한다.
  if (await isResponding()) {
    throw new Error(`${PORT}번 포트를 다른 프로그램이 쓰고 있습니다.`)
  }

  const app = spawn(
    process.execPath,
    [
      '--import',
      join(import.meta.dirname, 'fake-kakao.mts'),
      'node_modules/next/dist/bin/next',
      'start',
      '--port',
      String(PORT),
    ],
    {
      cwd: APP_FOLDER,
      // .env의 키보다 먼저 쓰인다. 실제 키는 쓰지 않는다.
      env: { ...process.env, KAKAO_REST_API_KEY: 'lighthouse' },
      stdio: ['ignore', 'ignore', 'inherit'],
    },
  )
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    await wait(200)
    if (app.exitCode !== null) break
    if (await isResponding()) return app
  }
  app.kill()
  throw new Error('앱을 실행하지 못했습니다.')
}

const measure = async (
  browser: Browser,
  { id, label, config }: (typeof DEVICES)[number],
) => {
  // 기기마다 새 저장소에서 시작한다.
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  const session = await page.createCDPSession()
  const flow = await startFlow(page, {
    name: `CERTICOS BOOKS ${label}`,
    config,
    // 저장소를 지우면 찜한 책이 사라진다.
    flags: { disableStorageReset: true, locale: 'ko' },
  })

  const find = (selector: string) => page.locator(selector).setTimeout(10_000)
  const press = (name: string) =>
    find(`::-p-aria([name="${name}"][role="button"])`).click()

  /** 오류 화면을 재고 지나치지 않게, 있어야 하는 것이 보이는지 확인한다. */
  const open = async (name: string, path: string, expected: string) => {
    for (let run = 0; run < RUN_COUNT; run += 1) {
      console.error(`${label}: ${name} ${run + 1}/${RUN_COUNT}`)
      // 저장소는 두고 받은 파일만 지워, 매번 처음 여는 것처럼 잰다.
      await session.send('Network.clearBrowserCache')
      await flow.navigate(`${BASE_URL}${path}`, { name })
      await find(expected).wait()
    }
  }

  await open('검색 전', '/', '::-p-aria([name="검색어"][role="textbox"])')
  await open(
    '검색 결과',
    `/?${new URLSearchParams({ query: '소설', page: '1' })}`,
    `::-p-text(${getFirstTitle(1)})`,
  )

  console.error(`${label}: 동작과 멈춘 화면`)
  await flow.startTimespan({ name: '찜하고 2페이지로 옮겨 책 펼치기' })
  await press('찜하기')
  await press('2페이지')
  await find(`::-p-text(${getFirstTitle(2)})`).wait()
  await press('상세보기')
  await find('::-p-text(책 소개)').wait()
  await page.waitForNetworkIdle()
  await flow.endTimespan()
  await flow.snapshot({ name: '펼친 책' })

  await press('상세검색')
  await find('::-p-aria([name="상세 검색"][role="dialog"])').wait()
  await flow.snapshot({ name: '상세 검색 팝업' })

  await open('내가 찜한 책', '/favorites?page=1', `::-p-text(${getFirstTitle(1)})`)

  const reportPath = join(REPORT_FOLDER, `${id}.html`)
  writeFileSync(reportPath, await flow.generateReport())
  const summary = createSummary(await flow.createFlowResult())
  await context.close()
  return `## ${label}\n\n${summary}\n\n보고서: ${reportPath}`
}

mkdirSync(REPORT_FOLDER, { recursive: true })
const app = await startApp()
try {
  const browser = await launch({
    executablePath: chromium.executablePath(),
    args: COVER_BROWSER_ARGS,
  })
  try {
    const coverServer = await startCoverServer(browser)
    const summaries: string[] = []
    // 함께 재면 서로 느려진다.
    for (const device of DEVICES) summaries.push(await measure(browser, device))
    coverServer.close()

    console.log(summaries.join('\n\n'))
    console.log(
      '\n이 컴퓨터에서 더미 Kakao로 쟀다. 모바일은 느린 휴대폰과 통신을 흉내 낸 결과다.',
    )
    console.log(
      '재지 않은 것: 실제 Kakao의 응답과 표지, 배포한 주소, 오류 화면, 결과 없음, 저장 실패 토스트.',
    )
  } finally {
    await browser.close()
  }
} finally {
  app.kill()
}
