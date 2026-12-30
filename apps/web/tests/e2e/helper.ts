import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

/** 시계를 멈춰 둘 시각 */
export const RECEIVED_AT = new Date('2026-01-01T00:00:00Z').getTime()

/** 오류 화면의 버튼이다. 토스트에도 이름이 같은 버튼이 있어 본문에서만 찾는다. */
export const getRetryButton = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: '다시 시도' })

export const getBackButton = (page: Page) =>
  page.getByRole('button', { name: '뒤로 가기' })

export const expectAtTop = (page: Page) =>
  expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

/** 글자가 화면에서 사라진 횟수를 센다. 화면이 바뀔 때마다 확인해 잠깐 사라진 것도 찾는다. */
export const watchText = async (page: Page, text: string) => {
  const missed = await page.evaluateHandle((expected) => {
    const count = { value: 0 }
    new MutationObserver(() => {
      if (!document.body.innerText.includes(expected)) count.value += 1
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
    return count
  }, text)
  return async () => (await missed.jsonValue()).value
}

export const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

export type Box = { x: number; y: number; width: number; height: number }

/** 브라우저는 색을 `rgb(…)`로 돌려준다. `#`으로 적은 색을 같은 모양으로 바꾼다. */
export const toRgb = (hex: string) => {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return `rgb(${channels.join(', ')})`
}

// TODO: 팔레트(theme.css)의 값을 쓰도록 바꾼다.
export const BLUE = toRgb('#4880ee')
export const LIGHT_GREY = toRgb('#f2f4f6')
export const SUBTITLE_GREY = toRgb('#8d94a0')
export const WHITE = toRgb('#ffffff')

/** 흰 바탕에 칠했을 때 보이는 색을 읽는다. 투명도가 있으면 브라우저가 다른 모양으로 적어 글자로는 비교할 수 없다. */
export const paintOnWhite = (page: Page, color: string) =>
  page.evaluate((painted) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('색을 읽을 수 없습니다.')
    // Safari는 rgb로 적은 반투명한 색만 조금 다르게 칠해, 모두 같은 형식으로 바꾼다.
    const unified = `color-mix(in srgb, ${painted}, transparent 0%)`
    for (const layer of ['white', unified]) {
      context.fillStyle = layer
      context.fillRect(0, 0, 1, 1)
    }
    return [...context.getImageData(0, 0, 1, 1).data].join()
  }, color)

export const expectNoHorizontalScroll = async (page: Page, width: number) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width)

/** Safari는 Tab으로 링크를 선택하지 않고, Option을 함께 눌러야 선택한다. */
export const pressTab = (page: Page) =>
  page.keyboard.press(
    page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab',
  )

/** Tab만 눌러 요소를 선택한다. */
export const tabTo = async (page: Page, target: Locator) => {
  for (let count = 0; count < 100; count += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await pressTab(page)
  }
  throw new Error('Tab으로 선택할 수 없습니다.')
}

export const readBottom = async (locator: Locator) => {
  const { y, height } = await readBox(locator)
  return y + height
}

/** 스크롤할 수 없으면 화면의 높이와 같다. */
export const readPageHeight = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight)

type Area = {
  /** 남은 영역이 시작하는 높이. 위에 놓인 것의 아래 끝이다 */
  top: number
  first: Locator
  last: Locator
}

/** 위 여백은 남은 영역의 위 끝부터 first까지, 아래 여백은 last부터 페이지의 아래 끝까지다. */
export const readGaps = async (page: Page, { top, first, last }: Area) => ({
  above: (await readBox(first)).y - top,
  below: (await readPageHeight(page)) - (await readBottom(last)),
})

/** 스크롤 없이 남은 영역의 세로 가운데에 있는지 확인한다. */
export const expectCentered = async (page: Page, area: Area) => {
  const { above, below } = await readGaps(page, area)
  expect(below).toBeCloseTo(above, 0)
  expect(await readPageHeight(page)).toBe(page.viewportSize()?.height)
}
