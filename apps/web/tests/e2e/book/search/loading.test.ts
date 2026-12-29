import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  createErrorReply,
  createGate,
  expectClearBooks,
  expectCurrentPage,
  expectSearchingOnScreen,
  expectSkeleton,
  getBook,
  getBooks,
  getEmptyPicture,
  getEmptyText,
  getFailedText,
  getPageButton,
  getPagination,
  getSearchingText,
  getSearchInput,
  getSkeletonRows,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import {
  expectAtTop,
  getRetryButton,
  LIGHT_GREY,
  RECEIVED_AT,
  watchText,
} from '@/tests/e2e/helper'

/** 끝나지 않는 응답이다. */
const createPendingReply = () => new Promise<never>(() => {})

/** 멈춘 시계에서 화면이 바뀔 만큼만 흐르게 하는 시간. 0.5초보다 훨씬 짧아야 한다. */
const SETTLE_MS = 20

/** 누른 뒤 응답을 끝까지 받을 때까지 기다린다. */
const receiveReply = async (page: Page, act: () => Promise<void>) => {
  const received = page.waitForEvent('requestfinished', (request) =>
    request.url().includes('/api/book/search/book-list'),
  )
  await act()
  await received
}

test('SEARCH-17-4 SEARCH-17-7 새 검색어의 결과가 올 때까지 검색 중과 스켈레톤이 보이고 이전 검색의 책, 총 건수, 페이지 번호는 보이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.query === '고양이') await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getPagination(page)).toBeVisible()
  await search(page, '고양이')

  await expectSearchingOnScreen(page, true)
  await expectSkeleton(page)
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getPagination(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await expect(getPagination(page)).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeHidden()
  await expect(getSkeletonRows(page)).toHaveCount(0)
})

test('SEARCH-17-2 SEARCH-17-7 첫 검색 중에는 검색 중과 스켈레톤이 보이고 책 그림과 결과가 없다는 안내는 보이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await expect(getEmptyPicture(page)).toBeVisible()
  await search(page, '하루키')

  await expectSearchingOnScreen(page, true)
  await expectSkeleton(page)
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getEmptyText(page)).toBeHidden()
  await expect(getEmptyPicture(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSkeletonRows(page)).toHaveCount(0)
})

/** 막대와 순서대로 짝을 지어 비교하므로 스켈레톤에 놓인 막대의 순서와 같아야 한다. */
const readBookBoxes = async (page: Page) => {
  const book = getBooks(page).first()
  const slots = [
    book.getByRole('presentation'),
    book.getByRole('heading'),
    book.getByText('무라카미 하루키, 양억관'),
    book.getByText('민음사'),
    book.getByText('13,300원'),
    book.getByRole('link', { name: '구매하기' }),
    book.getByRole('button', { name: '상세보기' }),
  ]
  return Promise.all(
    slots.map(async (slot) => {
      const box = await slot.boundingBox()
      if (!box) throw new Error('화면에 보이지 않습니다.')
      return box
    }),
  )
}

const readSkeletonBars = (page: Page) =>
  getSkeletonRows(page).evaluateAll((rows) =>
    rows.map((row) =>
      Array.from(row.getElementsByTagName('*'))
        .filter((element) => element.childElementCount === 0)
        .map((bar) => {
          const { x, y, width, height } = bar.getBoundingClientRect()
          const color = getComputedStyle(bar).backgroundColor
          return { color, isVisible: bar.checkVisibility(), x, y, width, height }
        }),
    ),
  )

for (const width of [1440, 390, 320]) {
  test(`SEARCH-17-14 화면 폭 ${width}px에서 스켈레톤 10줄의 막대가 접힌 책의 표지, 제목, 저자, 출판사, 금액, 버튼 2개의 자리와 맞는다`, async ({
    page,
  }) => {
    const gate = createGate()
    await mockBookList(page, async (request) => {
      await gate.opened
      return createBooks({ ...request, totalCount: 21 })
    })
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/?query=하루키')
    // 리눅스는 글자마다 폭을 정수로 반올림해 금액과 버튼의 자리가 몇 px 달라진다.
    await page.addStyleTag({ content: '* { text-rendering: geometricPrecision }' })
    await expectSkeleton(page)
    const rows = await readSkeletonBars(page)

    const greyBar = expect.objectContaining({ color: LIGHT_GREY, isVisible: true })
    expect(rows).toEqual(Array.from({ length: 10 }, () => Array(7).fill(greyBar)))
    for (const bar of rows.flat()) {
      expect(bar.width).toBeGreaterThan(0)
      expect(bar.height).toBeGreaterThan(0)
    }

    gate.open()
    await expect(getBook(page, '하루키 1권')).toBeVisible()
    const boxes = await readBookBoxes(page)

    for (const [index, box] of boxes.entries()) {
      const bar = rows[0][index]
      const isText = index >= 1 && index <= 4

      expect(Math.abs(bar.x - box.x)).toBeLessThan(1)
      expect(Math.abs(bar.y + bar.height / 2 - (box.y + box.height / 2))).toBeLessThan(1)
      if (isText) {
        // 글자의 폭은 책마다 달라 막대가 글자의 자리를 넘지 않는지만 본다.
        expect(bar.width).toBeLessThan(box.width + 1)
        expect(bar.height).toBeLessThan(box.height + 1)
      } else {
        expect(Math.abs(bar.width - box.width)).toBeLessThan(1)
        expect(Math.abs(bar.height - box.height)).toBeLessThan(1)
      }
    }
  })
}

for (const width of [1440, 390, 320]) {
  test(`SEARCH-17-15 화면 폭 ${width}px에서 제목이 한 줄인 책 10권으로 바뀌어도 페이지 번호가 움직이지 않는다`, async ({
    page,
  }) => {
    const gate = createGate()
    await mockBookList(page, async (request) => {
      if (request.page === 2) await gate.opened
      return createBooks({ ...request, totalCount: 21 })
    })
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/?query=하루키')
    await getPageButton(page, '2페이지').click()
    await expectSkeleton(page)
    await expectAtTop(page)
    const waiting = await getPagination(page).boundingBox()

    gate.open()
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    expect(await getPagination(page).boundingBox()).toEqual(waiting)
  })
}

test('SEARCH-17-10 움직임 줄이기를 켜면 스켈레톤이 움직이지 않는다', async ({ page }) => {
  await mockBookList(page, () => createPendingReply())
  const countMoving = () =>
    page.evaluate(
      () =>
        document.getAnimations().filter(({ playState }) => playState === 'running')
          .length,
    )

  await page.goto('/?query=하루키')
  await expectSkeleton(page)
  expect(await countMoving()).toBeGreaterThan(0)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expectSkeleton(page)
  expect(await countMoving()).toBe(0)
})

for (const { name, address, move, title } of [
  {
    name: '첫 검색',
    address: '/',
    move: (page: Page) => search(page, '고양이'),
    title: '고양이 1권',
  },
  {
    name: '새 검색어',
    address: '/?query=하루키',
    move: (page: Page) => search(page, '고양이'),
    title: '고양이 1권',
  },
  {
    name: '처음 보는 페이지로 옮기기',
    address: '/?query=하루키',
    move: (page: Page) => getPageButton(page, '2페이지').click(),
    title: '하루키 11권',
  },
  {
    name: '다시 시도',
    address: '/?query=오류',
    move: (page: Page) => getRetryButton(page).click(),
    title: '오류 1권',
  },
]) {
  test(`SEARCH-17-11 ${name}의 결과가 바로 와도 스켈레톤이 0.5초는 보인다`, async ({
    page,
  }) => {
    await mockBookList(page, (request, attempt) =>
      request.query === '오류' && attempt === 1
        ? createErrorReply(400, 'INVALID_REQUEST')
        : createBooks({ ...request, totalCount: 21 }),
    )
    await page.clock.install({ time: RECEIVED_AT })
    await page.goto(address)
    await expect(
      getEmptyText(page).or(getRetryButton(page)).or(getBook(page, '하루키 1권')),
    ).toBeVisible()
    await page.clock.pauseAt(RECEIVED_AT + 60_000)

    await receiveReply(page, () => move(page))
    await page.clock.runFor(499)
    await expectSkeleton(page)

    await page.clock.runFor(SETTLE_MS)
    await expect(getBook(page, title)).toBeVisible()
    await expect(getSkeletonRows(page)).toHaveCount(0)
    await expect(getSearchingText(page)).toBeHidden()
  })
}

test('SEARCH-17-12 바로 실패해도 스켈레톤이 0.5초는 보인 뒤 오류 문구가 보인다', async ({
  page,
}) => {
  await mockBookList(page, () => createErrorReply(400, 'INVALID_REQUEST'))
  await page.clock.install({ time: RECEIVED_AT })
  await page.goto('/')
  await expect(getEmptyText(page)).toBeVisible()
  await page.clock.pauseAt(RECEIVED_AT + 60_000)

  await receiveReply(page, () => search(page, '하루키'))
  await page.clock.runFor(499)
  await expectSkeleton(page)
  await expect(getFailedText(page)).toBeHidden()

  await page.clock.runFor(SETTLE_MS)
  await expect(getFailedText(page)).toBeVisible()
  await expect(getSkeletonRows(page)).toHaveCount(0)
})

test('SEARCH-17-13 이미 본 결과로 돌아가면 0.5초를 기다리지 않고, 다시 불러온 결과도 받는 대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request, attempt) =>
    createBooks({ ...request, totalCount: attempt === 1 ? 21 : 35 }),
  )
  await page.clock.install({ time: RECEIVED_AT })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await page.clock.pauseAt(RECEIVED_AT + 60_000)

  await receiveReply(page, () => getPageButton(page, '1페이지').click())
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectClearBooks(page)
  await page.clock.runFor(SETTLE_MS)
  await expect(page.getByText('총 35건')).toBeVisible()

  // 받은 지 5초가 지나지 않은 결과는 시간이 흐르지 않아도 보인다.
  await getSearchInput(page).press('Enter')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()
})

test('SEARCH-17-6 처음 보는 페이지로 옮기는 동안 보던 책 대신 스켈레톤이 보이고 총 건수와 페이지 번호는 그대로다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await expect(page.getByText('총 21건')).toBeVisible()
  const countMissedCount = await watchText(page, '총 21건')
  const pageNumbers = await getPagination(page).getByRole('button').allTextContents()
  await getPageButton(page, '2페이지').click()

  await expect(page.getByRole('status').filter({ hasText: '검색 중…' })).toBeAttached()
  await expectSearchingOnScreen(page, false)
  // 같은 말을 화면 낭독기에 두 번 알리지 않는다.
  await expect(getSearchingText(page)).toHaveCount(1)
  await expectSkeleton(page)
  await expect(page.getByText('총 21건')).toBeVisible()
  await expect(getPagination(page).getByRole('button')).toHaveText(pageNumbers)
  await expectCurrentPage(page, 2)

  gate.open()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSkeletonRows(page)).toHaveCount(0)
  await expect(getSearchingText(page)).toBeHidden()
  expect(await countMissedCount()).toBe(0)
})

test('SEARCH-17-5 이미 본 결과로 돌아와 다시 불러오는 동안에도 총 건수가 그대로 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: request.query === '하루키' ? 21 : 35 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await expect(page.getByText('총 21건')).toBeVisible()
  await search(page, '고양이')
  await expect(page.getByText('총 35건')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page.getByText('총 21건')).toBeVisible()
  await expect(getSearchingText(page)).toBeAttached()
  await expectSearchingOnScreen(page, false)

  gate.open()
  await expect(getSearchingText(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeVisible()
})

test('SEARCH-17-8 5초가 지난 뒤 이미 본 페이지로 돌아오면 다시 불러오는 동안 책이 흐려지지 않고 그대로 보인다', async ({
  page,
}) => {
  const gate = createGate()
  const requests = await mockBookList(page, async (request, attempt) => {
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getPageButton(page, '1페이지').click()
  await expect(getSearchingText(page)).toBeAttached()
  await expectSearchingOnScreen(page, false)
  await expect(getSearchingText(page)).toHaveCount(1)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectClearBooks(page)

  gate.open()
  await expect(getSearchingText(page)).toBeHidden()
  await expectClearBooks(page)
  expect(requests.map((request) => request.page)).toEqual([1, 2, 1])
})

test('SEARCH-17-3 5초 안에 본 페이지로 돌아가면 검색 중 없이 바로 보인다', async ({
  page,
}) => {
  const gate = createGate()
  const requests = await mockBookList(page, async (request, attempt) => {
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 4999)
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  // 다시 요청했다면 응답이 오지 않아 검색 중이 남아 있다.
  await expect(getSearchingText(page)).toBeHidden()
  expect(requests.map((request) => request.page)).toEqual([1, 2])
})
