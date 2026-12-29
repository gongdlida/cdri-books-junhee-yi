import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import {
  createBooks,
  createErrorReply,
  createGate,
  createPendingReply,
  mockBookList,
} from '@/tests/e2e/book-list-api'
import { LIGHT_GREY } from '@/tests/e2e/color'
import {
  expectAtTop,
  expectClearBooks,
  expectCurrentPage,
  expectDetail,
  expectHistory,
  expectInitialScreen,
  expectSearchingOnScreen,
  expectSkeleton,
  getBook,
  getBookList,
  getBooks,
  getDetailButton,
  getEmptyPicture,
  getEmptyText,
  getFailedText,
  getHistory,
  getPageButton,
  getPagination,
  getRetryButton,
  getSearchingText,
  getSearchInput,
  getSkeletonRows,
  search,
  watchText,
} from '@/tests/e2e/screen'

const RECEIVED_AT = new Date('2026-01-01T00:00:00Z').getTime()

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

test('APP-01-1 SEARCH-01-1 검색하면 책 10개와 저자, 총 건수가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')

  await expect(getBooks(page)).toHaveCount(10)
  await expect(getBooks(page).first()).toContainText('하루키 1권')
  await expect(getBooks(page).first()).toContainText('무라카미 하루키, 양억관')
  await expect(page.getByText('총 21건')).toBeVisible()
})

test('APP-02-1 한 페이지에 10권이 보여도 총 건수는 전체 권수다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 11 }))
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
  await expect(page.getByText('총 11건')).toBeVisible()
})

test('APP-02-2 총 건수에 천 단위 쉼표를 넣는다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 12345 }))
  await page.goto('/?query=하루키')
  await expect(page.getByText('총 12,345건')).toBeVisible()
})

test('SEARCH-01-2 한글을 조합하다 Enter를 눌러도 한 번만, 입력한 글자 그대로 검색한다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/')
  await getSearchInput(page).focus()

  // 한글 입력기처럼 마지막 글자를 조합하는 중에 Enter를 누른다.
  const keyboard = await page.context().newCDPSession(page)
  await keyboard.send('Input.insertText', { text: '하루' })
  await keyboard.send('Input.imeSetComposition', {
    text: '키',
    selectionStart: 1,
    selectionEnd: 1,
  })
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')

  await keyboard.send('Input.insertText', { text: '키' })
  await page.keyboard.press('Enter')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requests).toEqual([{ query: '하루키', page: 1 }])
})

test('SEARCH-01-3 결과가 없으면 안내가 보이고 검색어는 남아 있다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 0 }))
  await page.goto('/')
  await search(page, '없는 책')

  await expect(page).toHaveURL(/query=/)
  await expect(getEmptyText(page)).toBeVisible()
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('없는 책')
})

test('APP-01-2 표지, 저자, 책 소개, 가격이 없는 책이 섞여 있어도 마지막이 아닌 페이지에 10권이 모두 보인다', async ({
  page,
}) => {
  const missing: Partial<Book>[] = [
    { thumbnail: null },
    { authors: [] },
    { contents: null },
    { price: null, salePrice: -1 },
    { thumbnail: null, authors: [], contents: null, price: null, salePrice: -1 },
  ]
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return {
      ...rest,
      books: books.map((book, index) => ({ ...book, ...missing[index] })),
    }
  })
  await page.goto('/')
  await search(page, '하루키')

  await expect(getBooks(page).getByRole('heading', { level: 2 })).toHaveText(
    Array.from({ length: 10 }, (_, index) => `하루키 ${index + 1}권`),
  )
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 1)
  await expect(getPageButton(page, '3페이지')).toBeVisible()
  await expect(getBooks(page).nth(1)).toContainText('저자 정보 없음')
  await expect(getBooks(page).nth(3)).toContainText('가격 정보 없음')
  await expect(getBooks(page).nth(4)).toContainText('저자 정보 없음')
  await expect(getBooks(page).nth(4)).toContainText('가격 정보 없음')
})

test('SEARCH-01-10 제목이나 출판사, 구매 링크가 없는 책이 빠져 9권만 와도 9권과 총 건수가 그대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return { ...rest, books: books.filter(({ title }) => title !== '하루키 3권') }
  })
  await page.goto('/')
  await search(page, '하루키')

  await expect(getBooks(page)).toHaveCount(9)
  await expect(getBook(page, '하루키 2권')).toBeVisible()
  await expect(getBook(page, '하루키 3권')).toBeHidden()
  await expect(getBook(page, '하루키 4권')).toBeVisible()
  await expect(page.getByText('총 21건')).toBeVisible()
})

test('SEARCH-01-8 5초가 지난 뒤 같은 검색어로 Enter를 누르면 이미 본 결과와 총 건수를 그대로 둔 채 다시 검색한다', async ({
  page,
}) => {
  const gate = createGate()
  const requests = await mockBookList(page, async (request, attempt) => {
    if (attempt === 1) return createBooks({ ...request, totalCount: 21 })
    await gate.opened
    return createBooks({ ...request, totalCount: 35 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/')
  await search(page, '하루키')
  await expect(page.getByText('총 21건')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBooks(page)).toHaveCount(10)
  await expectClearBooks(page)
  await expect(page.getByText('총 21건')).toBeVisible()

  gate.open()
  await expect(page.getByText('총 35건')).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()
  expect(requests).toHaveLength(2)
})

test('SEARCH-01-8 결과가 없던 검색어로 다시 검색해도 안내와 총 건수가 사라지지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: 0 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=없는 책')
  await expect(getEmptyText(page)).toBeVisible()
  const countMissedCount = await watchText(page, '총 0건')
  const countMissedEmptyText = await watchText(page, '검색된 결과가 없습니다.')

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()
  gate.open()
  await expect(getSearchingText(page)).toBeHidden()

  expect(await countMissedCount()).toBe(0)
  expect(await countMissedEmptyText()).toBe(0)
})

test('SEARCH-01-8 2페이지에서 같은 검색어로 Enter를 누르면 이미 본 1페이지를 보여주며 다시 검색한다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: attempt > 1 ? 35 : 21 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectClearBooks(page)
  await expect(page.getByText('총 21건')).toBeVisible()

  gate.open()
  await expect(page.getByText('총 35건')).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('1페이지를 본 적 없이 2페이지에서 같은 검색어로 Enter를 누르면 스켈레톤을 보여주며 1페이지부터 검색한다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 1) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()
  await expectSkeleton(page)
  await expect(page.getByText('총 21건')).toBeVisible()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page).toHaveURL(/page=1$/)

  await page.goBack()
  await expect(page).toHaveURL('/')
})

test('SEARCH-01-6 같은 검색어로 다시 검색해도 뒤로 한 번이면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getSearchInput(page).press('Enter')

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(getEmptyText(page)).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')
})

test('SEARCH-01-6 Enter를 길게 눌러도 뒤로 한 번이면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await getSearchInput(page).fill('하루키')
  // 떼지 않고 여러 번 누르면 브라우저는 누르고 있는 것으로 본다.
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
})

test('SEARCH-01-7 5초 안에 같은 검색어로 Enter를 누르면 다시 불러오지 않는다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request, attempt) =>
    createBooks({ ...request, totalCount: attempt === 1 ? 21 : 35 }),
  )
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/')
  await search(page, '하루키')
  await expect(page.getByText('총 21건')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 4999)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeVisible()

  // 다음 검색의 요청이 바로 뒤에 오는 것으로, 그 사이에 요청이 없었음을 확인한다.
  await search(page, '고양이')
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  expect(requests).toEqual([
    { query: '하루키', page: 1 },
    { query: '고양이', page: 1 },
  ])
})

for (const { name, query } of [
  { name: '지우고', query: '' },
  { name: '공백만 남기고', query: '   ' },
]) {
  test(`SEARCH-02-2 검색 결과에서 검색어를 ${name} Enter를 누르면 검색 전 화면이 보이고, 뒤로 가면 보던 검색 결과가 보인다`, async ({
    page,
  }) => {
    const requests = await mockBookList(page, (request) =>
      createBooks({ ...request, totalCount: 21 }),
    )
    await page.goto('/?query=하루키&page=2')
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    const address = page.url()

    await search(page, query)
    await expectInitialScreen(page)
    await expect(getSearchInput(page)).toBeFocused()
    expect(requests).toEqual([{ query: '하루키', page: 2 }])

    await page.goBack()
    await expect(page).toHaveURL(address)
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    await expect(getSearchInput(page)).toHaveValue('하루키')
  })

  test(`SEARCH-02-2 상세 검색 결과에서 전체 검색창을 ${name} Enter를 눌러도 검색 전 화면이 보인다`, async ({
    page,
  }) => {
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키&target=person')
    await expect(getBook(page, '하루키 1권')).toBeVisible()

    await search(page, query)
    await expectInitialScreen(page)
    await expectDetail(page, '제목', '')
  })

  test(`SEARCH-02-3 검색 전 화면에서 검색어를 ${name} Enter를 누르면 화면이 그대로이고, 뒤로 한 번이면 이전 화면이 보인다`, async ({
    page,
  }) => {
    const requests = await mockBookList(page, (request) =>
      createBooks({ ...request, totalCount: 21 }),
    )
    await page.goto('/favorites')
    await page.goto('/')
    await search(page, query)
    await expect(page).toHaveURL('/')
    await expect(getEmptyText(page)).toBeVisible()
    expect(requests).toEqual([])

    await page.goBack()
    await expect(page).toHaveURL('/favorites')
  })
}

test('SEARCH-02-3 검색 전 화면에서 빈 채로 Enter를 눌러도 열려 있던 검색 기록이 그대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.goBack()
  await expectInitialScreen(page)
  await expectHistory(page, ['하루키'])
  await getSearchInput(page).press('Enter')
  await expect(getHistory(page)).toBeVisible()
})

test('SEARCH-02-4 검색어를 지우고 Enter를 눌러도 검색 기록이 남아 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await search(page, '')
  await expectInitialScreen(page)
  await expect(getHistory(page)).toBeHidden()
  await expectHistory(page, ['하루키'])
})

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

test('검색에 실패하면 검색 중과 건수가 보이지 않는다', async ({ page }) => {
  const gate = createGate()
  await page.route('**/api/book/search/book-list?*', async (route) => {
    await gate.opened
    return route.abort()
  })
  await page.goto('/')
  await search(page, '하루키')
  await expect(getSearchingText(page)).toBeVisible()

  gate.open()
  await expect(getSearchingText(page)).toBeHidden()
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(page.getByText('도서 검색 결과')).toBeHidden()
})

test('SEARCH-18-11 다시 불러오다 실패한 결과로 돌아와도 책, 총 건수, 페이지 번호가 그대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/')
  await search(page, '하루키')
  await expect(getPagination(page)).toBeVisible()

  await page.route('**/api/book/search/book-list?*', (route) => route.abort())
  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  const failed = page.waitForEvent('requestfailed')
  await getSearchInput(page).press('Enter')
  await failed
  await page.goBack()
  await expect(getEmptyText(page)).toBeVisible()
  await page.goForward()

  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeVisible()
  await expect(getPagination(page)).toBeVisible()
})

for (const width of [767, 768, 1440]) {
  test(`화면 폭 ${width}px에서 검색창이 상세검색 버튼을 뺀 목록의 폭을 채운다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키')
    await expect(getBook(page, '하루키 1권')).toBeVisible()

    const readWidth = async (locator: Locator) =>
      (await locator.boundingBox())?.width ?? 0
    const searchBar = await readWidth(page.getByRole('search'))
    const detailButton = await readWidth(getDetailButton(page))
    // 검색창과 버튼 사이는 16px이다.
    expect(searchBar + 16 + detailButton).toBe(await readWidth(getBookList(page)))
  })
}

test('SEARCH-03-1 2페이지를 누르면 11번째 책부터 보이고 맨 위로 올라간다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()

  await expect(getBooks(page).first()).toContainText('하루키 11권')
  await expectAtTop(page)
  await expect(getBooks(page).first()).toBeInViewport()
  await expect(page).toHaveURL(/page=2/)
})

test('SEARCH-03-1 SEARCH-03-10 페이지 번호를 누르면 결과를 기다리지 않고 맨 위로 올라간다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()

  await expectAtTop(page)
  await expect(getSkeletonRows(page).first()).toBeInViewport()

  gate.open()
  await expect(getBook(page, '하루키 11권')).toBeInViewport()
})

test('SEARCH-03-2 새로운 검색을 하면 1페이지부터 보인다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=3')
  await expect(getBook(page, '하루키 21권')).toBeVisible()
  await search(page, '고양이')

  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('SEARCH-03-3 첫 페이지에서는 이전을, 마지막 페이지에서는 다음을 누를 수 없다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 15 }))
  await page.goto('/?query=하루키')
  await expect(getPageButton(page, '이전')).toBeDisabled()
  await expect(getPageButton(page, '다음')).toBeEnabled()

  await getPageButton(page, '다음').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getPageButton(page, '이전')).toBeEnabled()
  await expect(getPageButton(page, '다음')).toBeDisabled()
})

test('SEARCH-03-4 결과가 10개 이하이면 페이지 번호가 보이지 않는다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 10 }))
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
  await expect(getPagination(page)).toBeHidden()
})

test('SEARCH-03-5 5페이지에서는 번호가 3부터 7까지 보이고, 다음을 누르면 6페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 100 }))
  await page.goto('/?query=하루키&page=5')
  await expect(getPagination(page).getByRole('button')).toHaveText([
    '이전',
    '3',
    '4',
    '5',
    '6',
    '7',
    '다음',
  ])

  await getPageButton(page, '다음').click()
  await expect(getBook(page, '하루키 51권')).toBeVisible()
  await expectCurrentPage(page, 6)
})

test('SEARCH-03-6 500권을 넘으면 50페이지까지만 이동하고 총 건수는 전체를 보여준다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 12345 }))
  await page.goto('/?query=하루키&page=49')
  await getPageButton(page, '다음').click()

  await expect(getBook(page, '하루키 500권')).toBeVisible()
  await expectCurrentPage(page, 50)
  await expect(getPageButton(page, '다음')).toBeDisabled()
  await expect(getPageButton(page, '51페이지')).toBeHidden()
  await expect(page.getByText('총 12,345건')).toBeVisible()
})

test('SEARCH-03-7 2페이지가 마지막이라고 알리면 다음을 누를 수 없고 3페이지 번호가 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => ({
    ...createBooks({ ...request, totalCount: 25 }),
    lastPage: request.page === 2 ? 2 : 3,
  }))
  await page.goto('/?query=하루키')
  await expect(getPageButton(page, '3페이지')).toBeVisible()
  await getPageButton(page, '2페이지').click()

  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getPageButton(page, '다음')).toBeDisabled()
  await expect(getPageButton(page, '3페이지')).toBeHidden()
})

test('SEARCH-03-8 누른 페이지에 책이 없으면 스켈레톤을 보여준 뒤 1페이지가 보인다', async ({
  page,
}) => {
  const gate = createGate()
  const requests = await mockBookList(page, async (request) => {
    if (request.page === 3) return { totalCount: 50, lastPage: 5, books: [] }
    if (request.page === 1) await gate.opened
    return createBooks({ ...request, totalCount: 50 })
  })
  await page.goto('/?query=하루키&page=2')
  await getPageButton(page, '3페이지').click()

  await expect(page).toHaveURL(/page=1$/)
  await expectCurrentPage(page, 1)
  await expect(getSearchingText(page)).toBeVisible()
  await expectSkeleton(page)
  await expect(page.getByText('총 50건')).toBeVisible()
  await expect(getEmptyText(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
  expect(requests.map((request) => request.page)).toEqual([2, 3, 1])
})

test('SEARCH-03-11 현재 페이지 번호를 다시 누르면 맨 위로 올라가고 방문 기록이 늘지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/')
  await search(page, '하루키')
  await getPageButton(page, '1페이지').click()

  await expectAtTop(page)

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
})

test('SEARCH-03-12 움직임 줄이기를 켜면 페이지 번호를 눌렀을 때 바로 맨 위가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').scrollIntoViewIfNeeded()
  const passed = await page.evaluateHandle(() => {
    const start = window.scrollY
    const positions: number[] = []
    window.addEventListener('scroll', () => {
      if (window.scrollY !== start && window.scrollY !== 0) positions.push(window.scrollY)
    })
    return positions
  })
  await getPageButton(page, '2페이지').click()

  await expectAtTop(page)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  expect(await passed.jsonValue()).toEqual([])
})

test('SEARCH-04-1 2페이지에서 새로고침하면 같은 검색어의 2페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, 'C++ & 100%')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, 'C++ & 100% 11권')).toBeVisible()

  await page.reload()
  await expect(getBook(page, 'C++ & 100% 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('C++ & 100%')
  await expectCurrentPage(page, 2)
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

test('APP-08-1 마지막이 3페이지인데 주소가 99이면 3페이지가 보인다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=99')
  await expect(getBook(page, '하루키 21권')).toBeVisible()
  await expectCurrentPage(page, 3)
})

test('마지막 페이지를 넘긴 주소로 접속하면 책보다 총 건수와 페이지 번호가 먼저 보이고 목록 자리는 스켈레톤이다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 3) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키&page=99')
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 3)
  await expectSkeleton(page)

  gate.open()
  await expect(getBook(page, '하루키 21권')).toBeVisible()
})

test('APP-08-2 주소의 페이지 번호가 0이거나 글자이면 1페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  for (const wrongPage of ['0', 'abc']) {
    await page.goto(`/?query=하루키&page=${wrongPage}`)
    await expect(getBook(page, '하루키 1권')).toBeVisible()
    await expectCurrentPage(page, 1)
    await expect(page).toHaveURL(/page=1$/)
  }
})

test('APP-08-3 주소가 99이고 마지막 페이지에도 책이 없으면 1페이지가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    request.page === 1
      ? createBooks({ ...request, totalCount: 40 })
      : { totalCount: 40, lastPage: 4, books: [] },
  )
  await page.goto('/?query=하루키&page=99')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
  await expect(page).toHaveURL(/page=1$/)
  expect(requests.map((request) => request.page)).toEqual([50, 4, 1])
})

test('APP-08-4 주소가 99이면 4로 바뀌고, 뒤로 가기를 눌러도 99로 돌아가지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 40 }))
  await page.goto('/')
  await page.goto('/?query=하루키&page=99')
  await expect(getBook(page, '하루키 31권')).toBeVisible()
  await expect(page).toHaveURL(/page=4$/)

  await page.goBack()
  await expect(page).toHaveURL('/')
})

test('APP-08-5 검색하거나 2페이지에서 1페이지로 옮기면 주소의 페이지 번호가 1로 적혀 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page).toHaveURL(/page=1$/)

  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(page).toHaveURL(/page=2$/)
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page).toHaveURL(/page=1$/)
})

test('페이지 번호가 없는 주소로 접속하면 1페이지가 보이고 주소와 방문 기록은 그대로다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await page.goto('/?query=하루키')
  const address = page.url()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
  await expect(page).toHaveURL(address)

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
})

test('페이지 번호가 없는 주소에서 현재 페이지 번호를 다시 누르고 같은 검색어로 다시 검색해도 방문 기록이 늘지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await page.goto('/?query=하루키')
  const address = page.url()
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page).toHaveURL(address)

  await getSearchInput(page).press('Enter')
  await expect(page).toHaveURL(/page=1$/)
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
})
