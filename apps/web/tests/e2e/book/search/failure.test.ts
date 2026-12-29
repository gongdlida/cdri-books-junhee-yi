import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  createErrorReply,
  createGate,
  createHtmlReply,
  expectCurrentPage,
  expectSearchingOnScreen,
  expectSkeleton,
  getBook,
  getBookList,
  getEmptyText,
  getFailedText,
  getPageButton,
  getPagination,
  getSearchingText,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { getBackButton, getRetryButton, RECEIVED_AT, watchText } from '@/tests/e2e/helper'

const createServerError = () => createErrorReply(502, 'UPSTREAM_FAILED')

const failSecondPage = (request: { query: string; page: number }) =>
  request.page === 2 ? createServerError() : createBooks({ ...request, totalCount: 21 })

const expectOnlyFailure = async (page: Page) => {
  await expect(page.getByText('도서 검색 결과')).toBeHidden()
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getBookList(page)).toBeHidden()
  await expect(getPagination(page)).toBeHidden()
}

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

test('SEARCH-18-20 검색 한도를 넘으면 자동으로 다시 시도하지 않고 안내가 보이며 다시 시도는 없다', async ({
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

test('SEARCH-18-16 2페이지로 옮기다 실패하면 오류 문구와 버튼만 보이고 총 건수와 페이지 번호는 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, failSecondPage)
  await page.goto('/?query=하루키')
  await expect(page.getByText('총 21건')).toBeVisible()
  await getPageButton(page, '2페이지').click()

  await expect(getFailedText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getBackButton(page)).toBeVisible()
  await expectOnlyFailure(page)
  await expect(getSearchInput(page)).toHaveValue('하루키')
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
    name: '페이지 이동',
    address: '/?query=하루키',
    move: (page: Page) => getPageButton(page, '2페이지').click(),
    title: '하루키 11권',
  },
]) {
  test(`SEARCH-18-17 ${name}에 실패한 화면에서 다시 시도를 누르면 건수 자리에 검색 중이, 목록 자리에 스켈레톤이 보인다`, async ({
    page,
  }) => {
    const gate = createGate()
    await mockBookList(page, async (request, attempt) => {
      if (request.query === '하루키' && request.page === 1) {
        return createBooks({ ...request, totalCount: 35 })
      }
      if (attempt <= 2) return createServerError()
      await gate.opened
      return createBooks({ ...request, totalCount: 21 })
    })
    await page.goto(address)
    if (address !== '/') await expect(getBook(page, '하루키 1권')).toBeVisible()
    await move(page)
    await expect(getFailedText(page)).toBeVisible()
    // 화면 낭독기는 누르기 전부터 있던 자리의 글자가 바뀌어야 읽는다.
    const announcers = await page.getByRole('status').elementHandles()
    await getRetryButton(page).click()

    await expectSearchingOnScreen(page, true)
    // 같은 말을 화면 낭독기에 두 번 알리지 않는다.
    await expect(getSearchingText(page)).toHaveCount(1)
    const announced = await Promise.all(announcers.map((status) => status.textContent()))
    expect(announced).toContain('검색 중…')
    const searching = await getSearchingText(page).boundingBox()
    const label = await page.getByText('도서 검색 결과').boundingBox()
    expect(searching?.y).toBe(label?.y)

    await expect(getFailedText(page)).toBeHidden()
    await expect(getBackButton(page)).toBeHidden()
    await expectSkeleton(page)
    await expect(page.getByText(/총 .*건/)).toBeHidden()
    await expect(getPagination(page)).toBeHidden()

    gate.open()
    await expect(getBook(page, title)).toBeVisible()
    await expect(page.getByText('총 21건')).toBeVisible()
  })
}

test('SEARCH-18-18 2페이지로 옮기다 실패하면 다시 시도 다음에 뒤로 가기가 보이고, 누르면 1페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, failSecondPage)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()
  await expect(page.getByRole('alert').getByRole('button')).toHaveText([
    '다시 시도',
    '뒤로 가기',
  ])

  await getBackButton(page).click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()
  await expect(page.getByText('총 21건')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('SEARCH-18-19 검색한 주소를 바로 열었다가 실패하면 새로고침해도 뒤로 가기가 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, () => createServerError())
  await page.goto('/?query=하루키')
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getBackButton(page)).toBeHidden()

  await page.reload()
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getBackButton(page)).toBeHidden()
})

test('SEARCH-18-21 검색 전 화면에서 검색하다 한도를 넘으면 뒤로 가기만 보이고, 누르면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, () => createErrorReply(503, 'QUOTA_EXCEEDED'))
  await page.goto('/')
  await search(page, '하루키')
  await expect(page.getByText('지금은 검색할 수 없어요')).toBeVisible()
  await expect(page.getByRole('alert').getByRole('button')).toHaveText(['뒤로 가기'])

  await getBackButton(page).click()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')
})

test('SEARCH-18-22 실패한 화면에서 뒤로 갔다가 앞으로 돌아와도 총 건수와 페이지 번호 없이 오류 문구가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, failSecondPage)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()

  await page.goForward()
  await expect(getFailedText(page)).toBeVisible()
  await expectOnlyFailure(page)
  expect(requests.map((request) => request.page)).toEqual([1, 2, 2, 2, 2])
})

for (const { action, returnTo } of [
  {
    action: '페이지 번호를 눌러',
    returnTo: (page: Page) => getPageButton(page, '2페이지').click(),
  },
  { action: '앞으로 가기로', returnTo: (page: Page) => page.goForward() },
]) {
  test(`실패한 페이지에서 뒤로 갔다가 ${action} 다시 옮기는 동안 총 건수가 사라지지 않는다`, async ({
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
    await getBackButton(page).click()
    await expect(getBook(page, '하루키 1권')).toBeVisible()
    const countMissedCount = await watchText(page, '총 21건')

    await returnTo(page)
    await expect(getSearchingText(page)).toBeAttached()
    await expect(page.getByText('총 21건')).toBeVisible()
    await expectSkeleton(page)
    await expectCurrentPage(page, 2)

    gate.open()
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    expect(await countMissedCount()).toBe(0)
  })
}

test('다른 사이트에서 들어왔다가 실패하면 그 사이트로 나가는 뒤로 가기가 보이지 않는다', async ({
  baseURL,
  page,
}) => {
  await mockBookList(page, () => createServerError())
  await page.route('https://other.example/', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<a href="${baseURL}/?query=하루키">도서 검색으로</a>`,
    }),
  )
  // 이 앱의 화면이 더 앞에 있어도, 바로 이전 화면이 다른 사이트면 보이지 않아야 한다.
  await page.goto('/')
  await page.goto('https://other.example/')
  await page.getByRole('link').click()

  await expect(getRetryButton(page)).toBeVisible()
  await expect(getBackButton(page)).toBeHidden()
})

test('브라우저가 이전 화면이 있는지 알려주지 못하면 뒤로 가기가 보이지 않는다', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'navigation', { value: undefined }),
  )
  await mockBookList(page, failSecondPage)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getBackButton(page)).toBeHidden()
})

test('실패한 화면을 새로고침하면 화면 오류 없이 뒤로 가기가 다시 보인다', async ({
  page,
}) => {
  await mockBookList(page, failSecondPage)
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBackButton(page)).toBeVisible()

  // 서버에서 그린 화면과 브라우저의 첫 화면이 다르면 React가 오류를 남긴다.
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.reload()
  await expect(getBackButton(page)).toBeVisible()
  expect(errors.filter((error) => !error.includes('502'))).toEqual([])
})

test('1페이지를 본 적 없이 같은 검색어로 다시 검색하다 실패하면 오류 문구와 버튼만 보인다', async ({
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
  await expectOnlyFailure(page)
})

test('다시 불러오지 못한 결과에서 페이지를 옮기는 동안에도 총 건수가 남고 목록 자리는 스켈레톤이다', async ({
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
  await expectSkeleton(page)
  await expect(page.getByText('총 21건')).toBeVisible()
  gate.open()
  await expect(getBook(page, '하루키 21권')).toBeVisible()
})

test('실패한 화면에서 새 검색어로 검색하면 스켈레톤이 보이고 이전 검색의 책, 총 건수, 페이지 번호가 다시 나타나지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2) return createServerError()
    if (request.query === '고양이') await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getFailedText(page)).toBeVisible()

  await search(page, '고양이')
  await expect(getSearchingText(page)).toBeVisible()
  await expect(getFailedText(page)).toBeHidden()
  await expectSkeleton(page)
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getPagination(page)).toBeHidden()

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
