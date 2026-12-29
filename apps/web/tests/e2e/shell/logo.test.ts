import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  expectCurrentPage,
  expectDetail,
  expectHistory,
  expectInitialScreen,
  getBook,
  getEmptyText,
  getFavoritesTitle,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { tabTo } from '@/tests/e2e/helper'
import {
  getDialogButton,
  getLogo,
  getMenu,
  getResetDialog,
  resetFromLogo,
} from '@/tests/e2e/shell/helper'

test('COMMON-02-4 검색한 적이 없으면 내가 찜한 책에서 로고를 눌렀을 때 검색 전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getLogo(page).click()
  await expectInitialScreen(page)
})

test('COMMON-02-6 검색 결과에서 로고를 누르고 초기화하면 검색 전 화면이 보이고, 뒤로 가면 보던 검색 결과가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await resetFromLogo(page)
  await expectInitialScreen(page)

  await page.goBack()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)
})

test('COMMON-02-6 상세 검색 결과에서 검색창에 글자를 넣어 두고 초기화해도 검색 전 화면의 검색창은 비어 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&target=person')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getSearchInput(page).fill('고양이')

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await expectDetail(page, '제목', '')
})

test('검색 결과를 오래 보다가 인터넷이 끊긴 채로 초기화해도 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  // Next.js가 미리 받아 둔 화면을 버릴 만큼 시간을 보낸다.
  await page.clock.install()
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await page.clock.fastForward('10:00')
  await page.context().setOffline(true)

  await resetFromLogo(page)
  await expectInitialScreen(page)
})

test('COMMON-02-7 검색한 뒤 내가 찜한 책에서 로고를 누르고 초기화하면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

/** 검색 결과의 2페이지에서 로고를 누르고 다이얼로그를 닫으면, 화면과 방문 기록이 그대로이고 다시 검색하지 않는지 확인한다. */
const expectSearchResultKept = async (
  page: Page,
  closeDialog: (page: Page) => Promise<void>,
) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getLogo(page).click()
  await expect(getResetDialog(page)).toBeVisible()
  await closeDialog(page)
  await expect(getResetDialog(page)).toBeHidden()
  await expect(getLogo(page)).toBeFocused()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requests).toEqual([{ query: '하루키', page: 2 }])

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
}

test('COMMON-02-11 2페이지에서 내가 찜한 책에 갔다가 로고를 누르고 유지를 누르면 2페이지가 보이고, 뒤로 가면 내가 찜한 책이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await getLogo(page).click()
  await getDialogButton(page, '유지').click()
  await expect(getResetDialog(page)).toBeHidden()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test('COMMON-02-12 검색 결과에서 로고를 누르고 유지를 누르면 보던 화면이 그대로 보이고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await expectSearchResultKept(page, () => getDialogButton(page, '유지').click())
})

for (const { name, close } of [
  { name: 'Esc', close: (page: Page) => page.keyboard.press('Escape') },
  { name: '다이얼로그의 바깥', close: (page: Page) => page.mouse.click(5, 5) },
]) {
  test(`COMMON-02-13 검색 결과에서 ${name}을(를) 눌러 닫으면 보던 화면이 그대로 보이고 키보드 위치가 로고로 돌아간다`, async ({
    page,
  }) => {
    await expectSearchResultKept(page, close)
  })

  test(`COMMON-02-13 내가 찜한 책에서 ${name}을(를) 눌러 닫으면 보던 화면이 그대로 보이고 키보드 위치가 로고로 돌아간다`, async ({
    page,
  }) => {
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키&page=2')
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    await getMenu(page, '내가 찜한 책').click()
    await expect(getFavoritesTitle(page)).toBeVisible()

    await getLogo(page).click()
    await expect(getResetDialog(page)).toBeVisible()
    await close(page)
    await expect(getResetDialog(page)).toBeHidden()
    await expect(getLogo(page)).toBeFocused()
    await expect(page).toHaveURL('/favorites')
    await expect(getFavoritesTitle(page)).toBeVisible()

    await page.goBack()
    await expect(getBook(page, '하루키 11권')).toBeVisible()
  })
}

test('COMMON-02-9 검색 전 화면에서 로고를 누르면 다이얼로그가 보이지 않고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await getLogo(page).click()
  await expectInitialScreen(page)
  await expect(getResetDialog(page)).toBeHidden()

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

for (const { name, address } of [
  { name: '검색어가 아닌 값만', address: '/?utm_source=share' },
  { name: '공백뿐인 검색어가', address: '/?query=%20' },
]) {
  test(`COMMON-02-9 주소에 ${name} 있어도 검색 전 화면이면 다이얼로그가 보이지 않는다`, async ({
    page,
  }) => {
    await page.goto(address)
    await expect(getEmptyText(page)).toBeVisible()
    await getLogo(page).click()
    await expect(getResetDialog(page)).toBeHidden()
    await expect(getEmptyText(page)).toBeVisible()
  })
}

test('COMMON-02-10 초기화해도 검색 기록이 남아 있다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await expectHistory(page, ['하루키'])
})

test('APP-07-1 마우스 없이 로고로 검색을 초기화하거나 유지할 수 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await tabTo(page, getLogo(page))
  await page.keyboard.press('Enter')
  await expect(getDialogButton(page, '유지')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getResetDialog(page)).toBeHidden()
  await expect(getLogo(page)).toBeFocused()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(getDialogButton(page, '유지')).toBeFocused()
  await tabTo(page, getDialogButton(page, '초기화'))
  await page.keyboard.press('Enter')
  await expectInitialScreen(page)
})
