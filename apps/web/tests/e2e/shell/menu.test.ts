import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  createBooks,
  expectCurrentPage,
  expectDetail,
  expectInitialScreen,
  getBook,
  getFavoritesTitle,
  getPageButton,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { BLUE, readBox } from '@/tests/e2e/helper'
import { getLogo, getMenu, getResetDialog, resetFromLogo } from '@/tests/e2e/shell/helper'

test('COMMON-01-1 현재 페이지의 메뉴에만 밑줄이 보인다', async ({ page }) => {
  const expectUnderlined = async (current: string, other: string) => {
    await expect(getMenu(page, current)).toHaveCSS('border-bottom-color', BLUE)
    await expect(getMenu(page, other)).not.toHaveCSS('border-bottom-color', BLUE)
  }

  await page.goto('/')
  await expectUnderlined('도서 검색', '내가 찜한 책')
  await getMenu(page, '내가 찜한 책').click()
  await expect(page).toHaveURL('/favorites')
  await expectUnderlined('내가 찜한 책', '도서 검색')
})

test('COMMON-01-3 검색 결과의 2페이지에서 도서 검색을 누르면 화면이 그대로이고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  expect(requests).toEqual([{ query: '하루키', page: 2 }])
})

test('COMMON-01-3 검색 전 화면에서 도서 검색을 눌러도 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test('COMMON-01-4 2페이지에서 내가 찜한 책에 갔다가 도서 검색을 누르면 2페이지가 보이고, 뒤로 가면 거쳐 온 순서대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await page.goBack()
  await expectInitialScreen(page)
})

test('COMMON-01-5 검색한 적이 없으면 내가 찜한 책에서 도서 검색을 눌렀을 때 검색 전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/')
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('COMMON-01-6 내가 찜한 책에서 새로고침하고 도서 검색을 누르면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await page.reload()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('COMMON-01-8 상세 검색 결과에서 내가 찜한 책에 갔다가 도서 검색을 누르면 같은 상세 검색 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키&target=person&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expectCurrentPage(page, 2)
  await expect(getSearchInput(page)).toHaveValue('')
  await expectDetail(page, '저자명', '하루키')
  for (const request of requests) {
    expect(request).toEqual({ query: '하루키', target: 'person', page: 2 })
  }
})

test('COMMON-01-9 검색을 초기화한 뒤 내가 찜한 책에서 도서 검색을 누르면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await resetFromLogo(page)
  await expectInitialScreen(page)

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('새 탭으로 열면 도서 검색 메뉴는 같은 검색을, 로고는 묻지 않고 검색 전 화면을 보여준다', async ({
  page,
}) => {
  // 새 탭의 요청에도 정해 둔 응답을 쓴다.
  await page
    .context()
    .route('**/api/book/search/book-list?*', (route) =>
      route.fulfill({ json: createBooks({ query: '하루키', page: 2, totalCount: 21 }) }),
    )
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  const address = page.url()
  const openInNewTab = async (link: Locator) => {
    const opened = page.context().waitForEvent('page')
    await link.click({ modifiers: ['ControlOrMeta'] })
    return opened
  }
  const expectNewTabs = async () => {
    const searchTab = await openInNewTab(getMenu(page, '도서 검색'))
    await expect(searchTab).toHaveURL(address)
    await expect(getBook(searchTab, '하루키 11권')).toBeVisible()
    await expectInitialScreen(await openInNewTab(getLogo(page)))
    await expect(getResetDialog(page)).toBeHidden()
  }

  await expectNewTabs()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await expectNewTabs()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test.describe('자바스크립트를 실행하기 전', () => {
  test.use({ javaScriptEnabled: false })

  test('처음 받은 HTML에 헤더의 로고와 메뉴가 모두 있다', async ({ page }) => {
    for (const address of ['/', '/favorites', '/no-such-page']) {
      await page.goto(address)
      await expect(getLogo(page)).toBeVisible()
      await expect(getMenu(page, '도서 검색')).toBeVisible()
      await expect(getMenu(page, '내가 찜한 책')).toBeVisible()
    }
  })
})

test('페이지 번호가 없는 주소로 접속해도 도서 검색 메뉴는 보던 화면을 그대로 보여준다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키')
  const address = page.url()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  expect(requests).toEqual([{ query: '하루키', page: 1 }])

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await page.goForward()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
})

test('APP-06-1 767px이면 모바일 배치로, 768px이면 데스크톱 배치로 보인다', async ({
  page,
}) => {
  const isMenuBelowLogo = async () => {
    const logo = await readBox(getLogo(page))
    const menu = await readBox(getMenu(page, '도서 검색'))
    return menu.y >= logo.y + logo.height
  }

  await page.setViewportSize({ width: 767, height: 800 })
  await page.goto('/')
  expect(await isMenuBelowLogo()).toBe(true)
  await page.setViewportSize({ width: 768, height: 800 })
  expect(await isMenuBelowLogo()).toBe(false)

  const logo = await readBox(getLogo(page))
  const menu = await readBox(getMenu(page, '도서 검색'))
  expect(menu.x).toBeGreaterThan(logo.x + logo.width)
})
