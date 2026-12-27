import { expect, test } from '@playwright/test'

import { createBooks, createGate, mockBookList, serverError } from './book-list-api'
import {
  book,
  bookList,
  emptyText,
  expectCurrentPage,
  failedText,
  pageButton,
  pagination,
  retryButton,
  search,
  searchingText,
  searchInput,
} from './screen'

test('SEARCH-18-1 서버 오류가 한 번 났다가 돌아오면 오류 없이 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    request.attempt === 1 ? serverError : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키')
  await expect(book(page, '하루키 1권').or(failedText(page))).toBeVisible()
  await expect(failedText(page)).toBeHidden()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-2 서버 오류가 계속되면 오류 문구와 다시 시도가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => serverError)
  await page.goto('/?query=하루키')
  await expect(failedText(page)).toBeVisible()
  await expect(retryButton(page)).toBeVisible()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-3 검색 한도를 넘으면 다시 시도하지 않고 안내만 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => ({
    status: 503,
    body: { code: 'QUOTA_EXCEEDED', message: '' },
  }))
  await page.goto('/?query=하루키')
  await expect(page.getByText('지금은 검색할 수 없어요')).toBeVisible()
  await expect(retryButton(page)).toBeHidden()
  expect(requests).toHaveLength(1)
})

test('SEARCH-18-4 인터넷이 끊기면 다시 시도하지 않고 안내와 다시 시도가 보인다', async ({
  context,
  page,
}) => {
  await page.goto('/')
  await context.setOffline(true)
  let requestCount = 0
  page.on('request', (request) => {
    if (request.url().includes('/api/')) requestCount += 1
  })
  await search(page, '하루키')

  await expect(page.getByText('인터넷 연결을 확인해 주세요')).toBeVisible()
  await expect(retryButton(page)).toBeVisible()
  await expect(searchInput(page)).toHaveValue('하루키')
  expect(requestCount).toBe(1)
})

test('SEARCH-18-5 2페이지로 옮기다 실패하면 오류가 보이고, 다시 시도하면 2페이지가 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2 && request.attempt <= 2) return serverError
    if (request.page === 2) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await pageButton(page, '2페이지').click()
  await expect(failedText(page)).toBeVisible()
  await expect(bookList(page)).toBeHidden()

  await retryButton(page).click()
  await expect(searchingText(page)).toBeVisible()
  await expect(bookList(page)).toBeHidden()
  gate.open()
  await expect(book(page, '하루키 11권')).toBeVisible()
  await expect(failedText(page)).toBeHidden()
})

test('SEARCH-18-6 받은 책의 정보가 모두 잘못됐으면 결과 없음이 아니라 오류가 보인다', async ({
  page,
}) => {
  await mockBookList(page, () => serverError)
  await page.goto('/?query=하루키')
  await expect(failedText(page)).toBeVisible()
  await expect(emptyText(page)).toBeHidden()
})

test('SEARCH-18-7 다른 곳이 대신 답하면 자동으로 다시 시도하지 않고 오류가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => ({
    body: '<html>와이파이 로그인</html>',
  }))
  await page.goto('/?query=하루키')
  await expect(failedText(page)).toBeVisible()
  await expect(retryButton(page)).toBeVisible()
  expect(requests).toHaveLength(1)
})

test('SEARCH-18-8 시간 안에 답이 없으면 한 번 더 시도하고 오류가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => ({
    status: 504,
    body: { code: 'UPSTREAM_TIMEOUT', message: '' },
  }))
  await page.goto('/?query=하루키')
  await expect(failedText(page)).toBeVisible()
  await expect(retryButton(page)).toBeVisible()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-9 2페이지로 옮기다 실패하면 총 건수가 남고 현재 페이지는 2다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.page === 2 ? serverError : createBooks({ ...request, totalCount: 21 }),
  )
  await page.clock.install()
  await page.goto('/?query=하루키')
  await expect(book(page, '하루키 1권')).toBeVisible()
  await pageButton(page, '2페이지').click()
  await page.clock.runFor(2000)
  await expect(failedText(page)).toBeVisible()

  // 쓰지 않는 결과가 캐시에서 지워지는 5분이 지나도 남아 있어야 한다.
  await page.clock.runFor(6 * 60 * 1000)
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 2)
})

test('SEARCH-18-10 새 검색어로 검색하다 실패하면 이전 검색의 결과가 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.query === '고양이'
      ? serverError
      : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키')
  await expect(book(page, '하루키 1권')).toBeVisible()
  await search(page, '고양이')

  await expect(failedText(page)).toBeVisible()
  await expect(bookList(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeHidden()
  await expect(pagination(page)).toBeHidden()
  await expect(searchInput(page)).toHaveValue('고양이')
})

test('SEARCH-18-11 이미 본 결과로 돌아왔을 때 다시 불러오지 못해도 그 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    request.attempt > 1 ? serverError : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키')
  await pageButton(page, '2페이지').click()
  await expect(book(page, '하루키 11권')).toBeVisible()
  await page.goBack()
  await expect(book(page, '하루키 1권')).toBeVisible()

  // 다시 불러오기가 두 번 모두 실패할 때까지 기다린다.
  await expect.poll(() => requests.length).toBe(4)
  await expect(failedText(page)).toBeHidden()
  await expect(book(page, '하루키 1권')).toBeVisible()
  await expect(page.getByText('총 21건')).toBeVisible()
})
