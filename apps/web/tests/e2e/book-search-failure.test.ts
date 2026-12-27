import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import {
  createBooks,
  createErrorReply,
  createGate,
  createHtmlReply,
  mockBookList,
} from './book-list-api'
import {
  expectCurrentPage,
  expectSearchingOnScreen,
  getBook,
  getBookList,
  getEmptyText,
  getFailedText,
  getPageButton,
  getPagination,
  getRetryButton,
  getSearchingText,
  getSearchInput,
  search,
  watchText,
} from './screen'

const RECEIVED_AT = new Date('2026-01-01T00:00:00Z').getTime()

const createServerError = () => createErrorReply(502, 'UPSTREAM_FAILED')

test('SEARCH-18-1 서버 오류가 한 번 났다가 돌아오면 오류 없이 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request, attempt) =>
    attempt === 1 ? createServerError() : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권').or(getFailedText(page))).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-2 서버 오류가 계속되면 오류 문구와 다시 시도가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => createServerError())
  await page.goto('/?query=하루키')
  await expect(getFailedText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-3 검색 한도를 넘으면 다시 시도하지 않고 안내만 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => createErrorReply(503, 'QUOTA_EXCEEDED'))
  await page.goto('/?query=하루키')
  await expect(page.getByText('지금은 검색할 수 없어요')).toBeVisible()
  await expect(getRetryButton(page)).toBeHidden()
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
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requestCount).toBe(1)
})

test('SEARCH-18-5 2페이지로 옮기다 실패하면 오류가 보이고, 다시 시도하면 2페이지가 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (request.page === 2 && attempt <= 2) return createServerError()
    if (request.page === 2) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()
  await expect(getBookList(page)).toBeHidden()

  await getRetryButton(page).click()
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBookList(page)).toBeHidden()
  gate.open()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()
})

test('SEARCH-18-6 받은 책의 정보가 모두 잘못됐으면 결과 없음이 아니라 오류가 보인다', async ({
  page,
}) => {
  await mockBookList(page, () => createServerError())
  await page.goto('/?query=하루키')
  await expect(getFailedText(page)).toBeVisible()
  await expect(getEmptyText(page)).toBeHidden()
})

test('SEARCH-18-7 다른 곳이 대신 답하면 자동으로 다시 시도하지 않고 오류가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () => createHtmlReply())
  await page.goto('/?query=하루키')
  await expect(getFailedText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
  expect(requests).toHaveLength(1)
})

test('SEARCH-18-8 시간 안에 답이 없으면 한 번 더 시도하고 오류가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, () =>
    createErrorReply(504, 'UPSTREAM_TIMEOUT'),
  )
  await page.goto('/?query=하루키')
  await expect(getFailedText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
  expect(requests).toHaveLength(2)
})

test('SEARCH-18-9 2페이지로 옮기다 실패하면 총 건수가 남고 현재 페이지는 2다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.page === 2
      ? createServerError()
      : createBooks({ ...request, totalCount: 21 }),
  )
  await page.clock.install()
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getPageButton(page, '2페이지').click()
  await page.clock.runFor(2000)
  await expect(getFailedText(page)).toBeVisible()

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
      ? createServerError()
      : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await search(page, '고양이')

  await expect(getFailedText(page)).toBeVisible()
  await expect(getBookList(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeHidden()
  await expect(getPagination(page)).toBeHidden()
  await expect(getSearchInput(page)).toHaveValue('고양이')
})

test('SEARCH-18-11 이미 본 결과로 돌아왔을 때 다시 불러오지 못해도 그 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request, attempt) =>
    attempt > 1 ? createServerError() : createBooks({ ...request, totalCount: 21 }),
  )
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await page.goBack()
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await expect(getSearchingText(page)).toBeHidden()
  expect(requests.map((request) => request.page)).toEqual([1, 2, 1, 1])
  await expect(getFailedText(page)).toBeHidden()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('SEARCH-18-12 5초가 지난 뒤 같은 검색어로 다시 검색하다 실패해도 이미 본 1페이지가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request, attempt) =>
    attempt > 1 ? createServerError() : createBooks({ ...request, totalCount: 21 }),
  )
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()

  await expect(getSearchingText(page)).toBeHidden()
  expect(requests).toHaveLength(3)
  await expect(getFailedText(page)).toBeHidden()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(page.getByText('총 21건')).toBeVisible()
})

for (const { action, button, title } of [
  { action: '다시 시도', button: getRetryButton, title: '하루키 11권' },
  {
    action: '처음 보는 3페이지',
    button: (page: Page) => getPageButton(page, '3페이지'),
    title: '하루키 21권',
  },
]) {
  test(`SEARCH-18-13 옮기다 실패한 화면에서 ${action}를 누르면 총 건수와 페이지 번호를 둔 채 목록 자리에 검색 중이 보인다`, async ({
    page,
  }) => {
    const gate = createGate()
    await mockBookList(page, async (request, attempt) => {
      if (request.page === 2 && attempt <= 2) return createServerError()
      if (request.page !== 1) await gate.opened
      return createBooks({ ...request, totalCount: 21 })
    })
    await page.goto('/?query=하루키')
    await getPageButton(page, '2페이지').click()
    await expect(getFailedText(page)).toBeVisible()
    const countMissedCount = await watchText(page, '총 21건')
    await button(page).click()

    await expectSearchingOnScreen(page, true)
    // 같은 말을 화면 낭독기에 두 번 알리지 않는다.
    await expect(getSearchingText(page)).toHaveCount(1)
    await expect(getFailedText(page)).toBeHidden()
    await expect(getBookList(page)).toBeHidden()
    const readTop = async (locator: Locator) => (await locator.boundingBox())?.y ?? NaN
    const searchingTop = await readTop(getSearchingText(page))
    expect(searchingTop).toBeGreaterThan(await readTop(page.getByText('총 21건')))
    expect(searchingTop).toBeLessThan(await readTop(getPagination(page)))

    gate.open()
    await expect(getBook(page, title)).toBeVisible()
    await expect(getSearchingText(page)).toBeHidden()
    expect(await countMissedCount()).toBe(0)
  })
}

for (const { name, address, isNewQuery } of [
  { name: '첫 검색', address: '/', isNewQuery: false },
  { name: '새 검색어', address: '/?query=하루키', isNewQuery: true },
]) {
  test(`SEARCH-18-14 ${name}에 실패한 화면에서 다시 시도를 누르면 건수 자리에 검색 중만 보인다`, async ({
    page,
  }) => {
    const gate = createGate()
    await mockBookList(page, async (request, attempt) => {
      if (request.query === '하루키') return createBooks({ ...request, totalCount: 35 })
      if (attempt <= 2) return createServerError()
      await gate.opened
      return createBooks({ ...request, totalCount: 21 })
    })
    await page.goto(address)
    if (isNewQuery) await expect(getBook(page, '하루키 1권')).toBeVisible()
    await search(page, '고양이')
    await expect(getFailedText(page)).toBeVisible()
    // 화면 낭독기는 누르기 전부터 있던 자리의 글자가 바뀌어야 읽는다.
    const announcers = await page.getByRole('status').elementHandles()
    await getRetryButton(page).click()

    await expectSearchingOnScreen(page, true)
    await expect(getSearchingText(page)).toHaveCount(1)
    const announced = await Promise.all(announcers.map((status) => status.textContent()))
    expect(announced).toContain('검색 중…')
    const searching = await getSearchingText(page).boundingBox()
    const label = await page.getByText('도서 검색 결과').boundingBox()
    expect(searching?.y).toBe(label?.y)

    await expect(getFailedText(page)).toBeHidden()
    await expect(getBookList(page)).toBeHidden()
    await expect(page.getByText(/총 .*건/)).toBeHidden()
    await expect(getPagination(page)).toBeHidden()

    gate.open()
    await expect(getBook(page, '고양이 1권')).toBeVisible()
    await expect(page.getByText('총 21건')).toBeVisible()
  })
}

test('SEARCH-18-15 옮기다 실패한 화면에서 이미 본 페이지를 누르면 그 페이지의 책이 바로 흐리게 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (request.page === 2) return createServerError()
    if (attempt > 1) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()
  const countMissedCount = await watchText(page, '총 21건')

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getBookList(page)).toHaveCSS('opacity', '0.4')
  await expectSearchingOnScreen(page, false)
  await expect(getSearchingText(page)).toHaveCount(1)
  await expectCurrentPage(page, 1)

  gate.open()
  await expect(getBookList(page)).toHaveCSS('opacity', '1')
  expect(await countMissedCount()).toBe(0)
})

test('1페이지를 본 적 없이 같은 검색어로 다시 검색하다 실패하면 총 건수가 남고 현재 페이지는 1이다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.page === 1
      ? createServerError()
      : createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await getSearchInput(page).press('Enter')

  await expect(getFailedText(page)).toBeVisible()
  await expect(getBookList(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('다시 불러오지 못한 결과에서 페이지를 옮기는 동안에도 보던 목록이 남아 있다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    if (request.page === 1 && attempt > 1) return createServerError()
    if (request.page === 3) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await getSearchInput(page).press('Enter')
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()

  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchingText(page)).toBeHidden()

  await getPageButton(page, '3페이지').click()
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  gate.open()
  await expect(getBook(page, '하루키 21권')).toBeVisible()
})

test('실패한 화면에서 다른 페이지나 새 검색어로 옮기면 사라진 목록이 다시 나타나지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2) return createServerError()
    if (request.page === 3 || request.query === '고양이') await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()

  await getPageButton(page, '3페이지').click()
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()
  await expect(getBookList(page)).toBeHidden()
  await expectCurrentPage(page, 3)

  await search(page, '고양이')
  await expect(getPagination(page)).toBeHidden()
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getBookList(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('마지막 페이지를 넘긴 주소로 접속해 실패하면 오류 문구만 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.page === 50
      ? { totalCount: 40, lastPage: 4, books: [] }
      : createServerError(),
  )
  await page.goto('/?query=하루키&page=99')

  await expect(getFailedText(page)).toBeVisible()
  await expect(page).toHaveURL(/page=4$/)
  await expect(page.getByText('도서 검색 결과')).toBeHidden()
  await expect(getPagination(page)).toBeHidden()
})
