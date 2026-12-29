import { expect, test } from '@playwright/test'

import {
  createBooks,
  createGate,
  expectCurrentPage,
  expectSkeleton,
  getBook,
  getBooks,
  getEmptyText,
  getPageButton,
  getPagination,
  getSearchingText,
  getSearchInput,
  getSkeletonRows,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { expectAtTop } from '@/tests/e2e/helper'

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
