import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  createBooks,
  getBook,
  getBooks,
  getBuyLink,
  getExpandButton,
  getIntroduction,
  getPageButton,
  mockBookList,
  openTenBooks,
  search,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { expectNoHorizontalScroll, readBox, RECEIVED_AT } from '@/tests/e2e/helper'

test('COMMON-03-1 상세보기를 누르면 책 소개와 원가가 보인다', async ({ page }) => {
  await openTenBooks(page)
  const book = getBooks(page).first()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(book.getByText('원가')).toBeHidden()

  await getExpandButton(book).click()
  await expect(getIntroduction(page)).toBeVisible()
  await expect(book.getByText('원가', { exact: true })).toBeVisible()
  await expect(book.getByText('16,000원', { exact: true })).toBeVisible()
})

test('COMMON-03-5 책 소개가 없는 책을 펼치면 책 소개 아래에 책 소개가 없습니다.가 보인다', async ({
  page,
}) => {
  await openTenBooks(page, { contents: null })
  const book = getBooks(page).first()
  const text = book.getByText('책 소개가 없습니다.', { exact: true })
  await expect(text).toBeHidden()

  await getExpandButton(book).click()
  await waitForMotion(book)
  await expect(text).toBeVisible()
  const heading = await readBox(book.getByRole('heading', { name: '책 소개' }))
  const textBox = await readBox(text)
  expect(textBox.x).toBe(heading.x)
  expect(textBox.y).toBeGreaterThanOrEqual(heading.y + heading.height)
})

test('COMMON-04-1 펼친 책의 상세보기를 누르면 책 소개와 원가가 사라진다', async ({
  page,
}) => {
  await openTenBooks(page)
  const book = getBooks(page).first()
  await getExpandButton(book).click()
  await expect(getIntroduction(page)).toBeVisible()

  await getExpandButton(book).click()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(book.getByText('원가', { exact: true })).toBeHidden()
  await expect(book.getByText(/원$/)).toHaveText('13,300원')
})

/** 상세보기를 누르고, 화면이 그려질 때마다 책의 높이와 아래 끝의 자리를 0.5초 동안 읽는다. */
const pressAndWatch = async (book: Locator) =>
  book.evaluate(
    async (item, button) => {
      const read = () => {
        const { height, bottom } = item.getBoundingClientRect()
        return { height, bottom }
      }
      const before = read()
      // 움직임의 시각은 화면을 그리는 시각을 따르므로 그 시각에 맞춰 누른다.
      const pressedAt = await new Promise<number>(requestAnimationFrame)
      if (button instanceof HTMLElement) button.click()
      const frames: { time: number; height: number; bottom: number }[] = []
      while (performance.now() - pressedAt < 500) {
        const time = await new Promise<number>(requestAnimationFrame)
        frames.push({ time: time - pressedAt, ...read() })
      }
      return { before, frames }
    },
    await getExpandButton(book).elementHandle(),
  )

const LONG_INTRODUCTION = { contents: '하루키 1권의 책 소개 '.repeat(200).trim() }

for (const width of [1440, 390]) {
  test(`COMMON-03-2 COMMON-04-2 화면 폭 ${width}px에서 펼치고 접을 때 책의 높이가 0.2초 동안 이어서 바뀐다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await openTenBooks(page)
    const book = getBooks(page).first()

    const expectSmooth = async () => {
      const { before, frames } = await pressAndWatch(book)
      const last = frames.at(-1)?.height ?? 0
      const isMoving = ({ height }: { height: number }) => height !== last
      const moving = frames.filter(isMoving)
      const direction = Math.sign(last - before.height)
      const heights = [before.height, ...frames.map(({ height }) => height)]

      // 한 방향으로만 바뀌고, 처음과 끝이 아닌 높이를 여러 번 지난다.
      expect(new Set(moving.map(({ height }) => height)).size).toBeGreaterThan(2)
      for (const [index, height] of heights.slice(1).entries()) {
        expect((height - (heights[index] ?? 0)) * direction).toBeGreaterThanOrEqual(0)
      }
      expect(moving.at(-1)?.time).toBeLessThan(300)
      // Safari는 시각을 1ms 단위로 알려 줘 200ms가 199ms로 보일 수 있다.
      expect(frames[moving.length]?.time).toBeGreaterThanOrEqual(199)
      return direction
    }

    expect(await expectSmooth()).toBe(1)
    expect(await expectSmooth()).toBe(-1)
  })
}

test('COMMON-03-2 COMMON-04-2 움직임 줄이기를 켜면 펼치고 접을 때 바로 바뀐다', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openTenBooks(page)
  for (const direction of [1, -1]) {
    const { before, frames } = await pressAndWatch(getBooks(page).first())
    const heights = [...new Set(frames.map(({ height }) => height))]
    expect(heights).toHaveLength(1)
    expect(Math.sign((heights[0] ?? 0) - before.height)).toBe(direction)
  }
})

for (const width of [390, 320]) {
  test(`COMMON-03-3 화면 폭 ${width}px에서 펼치면 스크롤하지 않아도 두 버튼이 보이고, 그 책을 지나 내려가면 따라오지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await openTenBooks(page, LONG_INTRODUCTION)
    const [first, second] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    await getExpandButton(second).click()
    await getExpandButton(first).click()
    await waitForMotion(first)

    const expectButtonsAtBottom = async (book: Locator) => {
      for (const button of [getBuyLink(book), getExpandButton(book)]) {
        await expect(button).toBeInViewport({ ratio: 1 })
        const { y, height } = await readBox(button)
        expect(y + height).toBe(844 - 16)
      }
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await expectButtonsAtBottom(first)

    // 첫 책을 지나면 첫 책의 버튼은 그 책 안에 남고, 펼쳐 둔 다음 책의 버튼이 붙는다.
    await second.evaluate((item) =>
      window.scrollBy(0, item.getBoundingClientRect().top - 300),
    )
    await expectButtonsAtBottom(second)
    const [item, button] = [await readBox(first), await readBox(getExpandButton(first))]
    // 브라우저에 따라 스크롤한 자리가 1px보다 작게 다르다.
    expect(Math.abs(item.y + item.height - 300)).toBeLessThan(1)
    expect(button.y + button.height).toBeLessThan(300)

    // 둘째 책도 지나면 아무 버튼도 따라오지 않는다.
    await getBooks(page)
      .nth(2)
      .evaluate((item) => item.scrollIntoView())
    await expect(getExpandButton(second)).not.toBeInViewport()
  })
}

for (const { name, order, scroll } of [
  { name: '책 소개를 내려 읽다가', order: 0, scroll: 700 },
  { name: '페이지의 끝까지 내려', order: 9, scroll: 100_000 },
]) {
  test(`COMMON-04-3 화면 폭 390px에서 ${name} 접어도 그 책이 화면에 보이고 화면이 튀지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 600 })
    await openTenBooks(page, order === 0 ? LONG_INTRODUCTION : {})
    const book = getBooks(page).nth(order)
    await getExpandButton(book).click()
    await waitForMotion(book)
    await page.evaluate((top) => window.scrollBy(0, top), scroll)
    expect((await readBox(book)).y).toBeLessThan(0)

    const { before, frames } = await pressAndWatch(book)
    await expect(book).toBeInViewport({ ratio: 1 })
    // 책의 아래 끝과 그다음에 오는 책이 보이던 자리에서 위로만 올라온다.
    const bottoms = [before.bottom, ...frames.map(({ bottom }) => bottom)]
    for (const [index, bottom] of bottoms.slice(1).entries()) {
      expect(bottom).toBeLessThanOrEqual((bottoms[index] ?? 0) + 1)
    }
  })
}

test('펼친 상태를 화면 낭독기에 알리고 화살표가 위아래로 바뀐다', async ({ page }) => {
  await openTenBooks(page)
  const button = getExpandButton(getBooks(page).first())
  /** 그림이 위아래로 뒤집혔으면 음수다. */
  const readArrow = () =>
    button.evaluate(({ lastElementChild }) =>
      lastElementChild instanceof SVGSVGElement
        ? lastElementChild.getScreenCTM()?.d
        : undefined,
    )

  await expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(await readArrow()).toBe(1)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(await readArrow()).toBe(-1)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(await readArrow()).toBe(1)
})

test('COMMON-03-4 키보드로 펼치고 접어도 상세보기를 선택한 자리가 그대로다', async ({
  page,
}) => {
  await openTenBooks(page)
  const button = getExpandButton(getBooks(page).first())
  await getBuyLink(getBooks(page).first()).focus()
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(getIntroduction(page)).toBeVisible()
  await expect(button).toBeFocused()
  await page.keyboard.press('Space')
  await expect(getIntroduction(page)).toBeHidden()
  await expect(button).toBeFocused()
})

test('COMMON-05-1 한 권을 펼친 채 다른 책을 펼치면 두 권 모두 펼쳐져 있다', async ({
  page,
}) => {
  await openTenBooks(page)
  await getExpandButton(getBooks(page).nth(0)).click()
  await getExpandButton(getBooks(page).nth(2)).click()
  await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()
  await expect(page.getByText('하루키 3권의 책 소개')).toBeVisible()
  await expect(page.getByText(/의 책 소개$/)).toHaveCount(2)
})

test('COMMON-05-2 같은 검색어로 다시 검색해 자리가 바뀌어도 펼친 책은 펼쳐져 있다', async ({
  page,
}) => {
  await mockBookList(page, (request, attempt) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 10 })
    return { ...rest, books: attempt === 1 ? books : [...books].reverse() }
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getExpandButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  // 5초가 지나지 않으면 다시 불러오지 않는다.
  await search(page, '하루키')
  await expect(page).toHaveURL(/page=1/)
  await expect(getIntroduction(page)).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await search(page, '하루키')
  await expect(getBooks(page).last()).toContainText('하루키 1권')
  await expect(getIntroduction(page)).toBeVisible()
  await expect(page.getByText(/의 책 소개$/)).toHaveCount(1)
})

test('COMMON-05-3 새 검색어로 검색하면 결과에 같은 책이 있어도 모두 접혀 있다', async ({
  page,
}) => {
  await mockBookList(page, ({ page: number }) =>
    createBooks({ query: '하루키', page: number, totalCount: 10 }),
  )
  await page.goto('/?query=하루키')
  await getExpandButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  await search(page, '무라카미')
  await expect(page).toHaveURL(/page=1/)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()

  // 받아 둔 결과로 바로 돌아가도 접혀 있다.
  await getExpandButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()
})

test('SEARCH-03-9 책을 펼친 채 다른 페이지로 옮겼다가 돌아오면 접혀 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await getExpandButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(getExpandButton(getBooks(page).first())).toHaveAttribute(
    'aria-expanded',
    'false',
  )
})

for (const width of [1440, 768, 390, 320]) {
  test(`화면 폭 ${width}px에서 접힌 항목의 두 버튼은 폭이 같고, 펼치면 정한 크기로 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page)
    const book = getBooks(page).first()
    const buyBox = await readBox(getBuyLink(book))
    const detailBox = await readBox(getExpandButton(book))
    expect(buyBox.width).toBeGreaterThanOrEqual(120)
    expect(detailBox).toMatchObject({ width: buyBox.width, y: buyBox.y, height: 48 })
    expect(detailBox.x).toBeCloseTo(buyBox.x + buyBox.width + 8)

    await getExpandButton(book).click()
    await waitForMotion(book)
    await expect(getIntroduction(page)).toBeVisible()
    if (width >= 768) {
      expect(await readBox(getBuyLink(book))).toMatchObject({ width: 240, height: 48 })
      // 상세보기는 접었을 때의 자리에, 금액과 구매하기는 맨 아래에 있다.
      const [item, detail, price, buy] = await Promise.all(
        [
          book,
          getExpandButton(book),
          book.getByText('원가', { exact: true }),
          getBuyLink(book),
        ].map(readBox),
      )
      expect(detail).toEqual(detailBox)
      expect(price.y).toBeGreaterThan(detail.y + detail.height)
      expect(buy.y).toBeGreaterThan(price.y + price.height)
      expect(item.y + item.height - (buy.y + buy.height)).toBe(41)
    } else {
      expect(await readBox(getBuyLink(book))).toMatchObject({
        width: buyBox.width,
        height: 48,
      })
    }
    await expectNoHorizontalScroll(page, width)
  })
}

for (const width of [1440, 768]) {
  for (const [name, title] of [
    ['한 줄', '하루키 1권'],
    ['두 줄', '아주 긴 책 제목 '.repeat(20).trim()],
  ] as const) {
    test(`COMMON-03-6 화면 폭 ${width}px에서 제목이 ${name}인 책을 펼치고 접어도 상세보기의 자리와 폭이 그대로다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await openTenBooks(page, { title })
      const book = getBooks(page).first()
      const closed = await readBox(getExpandButton(book))

      await getExpandButton(book).click()
      await waitForMotion(book)
      await expect(getIntroduction(page)).toBeVisible()
      expect(await readBox(getExpandButton(book))).toEqual(closed)

      await getExpandButton(book).click()
      await waitForMotion(book)
      await expect(getIntroduction(page)).toBeHidden()
      expect(await readBox(getExpandButton(book))).toEqual(closed)
    })
  }
}
