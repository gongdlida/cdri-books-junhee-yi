import { expect, test } from '@playwright/test'

import { createBooks, createGate, mockBookList } from './book-list-api'
import {
  getBook,
  getBookList,
  getBooks,
  getEmptyText,
  getSearchingText,
  getSearchInput,
  search,
} from './screen'

const RECEIVED_AT = new Date('2026-01-01T00:00:00Z').getTime()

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

test('SEARCH-01-4 잘못된 책이 빠져 9권만 와도 9권과 총 건수가 그대로 보인다', async ({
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

test('SEARCH-01-5 5초가 지난 뒤 같은 검색어로 Enter를 누르면 기존 목록을 남긴 채 다시 검색한다', async ({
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

  gate.open()
  await expect(page.getByText('총 35건')).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()
  expect(requests).toHaveLength(2)
})

test('SEARCH-01-5 2페이지에서 같은 검색어로 Enter를 누르면 1페이지부터 검색한다', async ({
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
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page).not.toHaveURL(/page=/)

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
  // 떼지 않고 여러 번 누르면 브라우저는 누르고 있는 것으로 본다. 키보드는 약 30ms마다 반복한다.
  for (let count = 0; count < 5; count += 1) {
    await page.keyboard.down('Enter')
    await page.waitForTimeout(30)
  }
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

test('SEARCH-02-1 비어 있거나 공백만 입력하고 Enter를 누르면 화면이 바뀌지 않는다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/')
  await search(page, '   ')
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()

  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  const address = page.url()

  for (const query of ['', '   ']) {
    await search(page, query)
    await expect(page).toHaveURL(address)
    await expect(getBook(page, '하루키 1권')).toBeVisible()
    await expect(page.getByText('총 21건')).toBeVisible()
  }
  expect(requests).toHaveLength(1)
})

test('새 검색어의 결과가 올 때까지 기존 목록이 남아 있고 검색 중이 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.query === '고양이') await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await search(page, '고양이')

  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  gate.open()
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeHidden()
})

test('첫 검색 중에는 결과가 없다는 안내가 보이지 않는다', async ({ page }) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await search(page, '하루키')

  await expect(getSearchingText(page)).toBeVisible()
  await expect(getEmptyText(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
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
})

test('768px보다 좁으면 검색창이 목록과 같은 폭을 채우고, 768px부터는 480px이다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  const readWidths = async () => ({
    searchBar: (await page.getByRole('search').boundingBox())?.width,
    bookList: (await getBookList(page).boundingBox())?.width,
  })

  await page.setViewportSize({ width: 767, height: 800 })
  const narrow = await readWidths()
  expect(narrow.searchBar).toBe(narrow.bookList)

  await page.setViewportSize({ width: 768, height: 800 })
  expect((await readWidths()).searchBar).toBe(480)
})
