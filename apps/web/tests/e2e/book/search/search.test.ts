import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import {
  createBooks,
  createGate,
  expectClearBooks,
  expectCurrentPage,
  expectDetail,
  expectHistory,
  expectInitialScreen,
  expectSkeleton,
  getBook,
  getBookList,
  getBooks,
  getDetailButton,
  getEmptyText,
  getHistory,
  getPageButton,
  getSearchingText,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { RECEIVED_AT, watchText } from '@/tests/e2e/helper'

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
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    '한글을 조합하는 입력은 Chromium만 흉내 낼 수 있다.',
  )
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

test('SEARCH-01-10 COMMON-18-5 정보가 하나씩 없는 책이 섞여 있어도 10권과 총 건수가 모두 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    const missing = [
      { title: null },
      { publisher: null },
      { url: null },
      { thumbnail: null },
      { authors: [] },
      { contents: null },
      { price: null },
      { salePrice: null },
    ]
    return {
      ...rest,
      books: books.map((book, index) => ({ ...book, ...missing[index] })),
    }
  })
  await page.goto('/')
  await search(page, '하루키')

  await expect(getBooks(page)).toHaveCount(10)
  await expect(getBooks(page).getByRole('heading', { level: 2 })).toHaveText([
    '제목 정보 없음',
    ...Array.from({ length: 9 }, (_, index) => `하루키 ${index + 2}권`),
  ])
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
