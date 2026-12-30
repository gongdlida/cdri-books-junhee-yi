import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import {
  breakReading,
  createBooks,
  expectCurrentPage,
  expectFavorite,
  expectFavoriteCount,
  expectHistory,
  getBooks,
  getEmptyText,
  getFavorites,
  getFavoritesTitle,
  getHeart,
  getPageButton,
  getPagination,
  getSearchInput,
  mockBookList,
  openFavorites,
  openSearch,
} from '@/tests/e2e/book/helper'
import { getRetryButton } from '@/tests/e2e/helper'

const JAVASCRIPT = {
  title: 'JavaScript 완벽 가이드',
  authors: ['김하늘', 'Jane Doe'],
  publisher: '예시출판',
}
const SEA = { title: '바다가 부른다', authors: ['이바다'], publisher: '물결출판' }
const AFTERNOON = { title: '창가의 오후', authors: ['한여름'], publisher: '바다출판' }

const getFavoriteInput = (page: Page) =>
  page.getByRole('textbox', { name: '찜한 책 검색어' })

const search = async (page: Page, query: string) => {
  await getFavoriteInput(page).fill(query)
  await getFavoriteInput(page).press('Enter')
}

/** 이 책들만 이 순서로 보이는지 확인한다. */
const expectTitles = async (page: Page, titles: string[]) => {
  await expect(getFavorites(page).getByRole('heading', { level: 2 })).toHaveText(titles)
  await expectFavoriteCount(page, titles.length)
}

const expectAll = (page: Page) =>
  expectTitles(page, [AFTERNOON.title, SEA.title, JAVASCRIPT.title])

/** 검색 결과의 앞에서부터 세 권을 찜하고 찜 목록을 연다. 나중에 찜한 책이 위에 보인다. */
const addThreeFavorites = async (page: Page) => {
  const changed: Partial<Book>[] = [JAVASCRIPT, SEA, AFTERNOON]
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 10 })
    return {
      ...rest,
      books: books.map((book, index) => ({ ...book, ...changed[index] })),
    }
  })
  await openSearch(page)
  for (const order of [1, 2, 3]) {
    await getHeart(page, order).click()
    await expectFavorite(getHeart(page, order), true)
  }
  await openFavorites(page)
  await expectAll(page)
}

test('FAV-08-1 제목, 저자, 출판사에 검색어가 들어 있는 책만 보이고, 영문 대소문자가 달라도 찾는다', async ({
  page,
}) => {
  await addThreeFavorites(page)

  await search(page, '바다')
  await expectTitles(page, [AFTERNOON.title, SEA.title])
  await expect(getFavoriteInput(page)).toBeFocused()

  await search(page, ' jane doe ')
  await expectTitles(page, [JAVASCRIPT.title])
  await search(page, 'JAVASCRIPT')
  await expectTitles(page, [JAVASCRIPT.title])
})

test('FAV-08-2 2페이지에서 검색하면 찾은 책이 1페이지부터 보이고, 페이지를 옮겨도 검색어가 남는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await openSearch(page)
  for (let order = 1; order <= 12; order += 1) {
    if (order === 11) {
      await getPageButton(page, '2페이지').click()
      await expect(getBooks(page).first()).toContainText('하루키 11권')
    }
    const heart = getHeart(page, order > 10 ? order - 10 : order)
    await heart.click()
    await expectFavorite(heart, true)
  }
  await openFavorites(page)
  await getPageButton(page, '2페이지').click()
  await expect(getFavorites(page)).toHaveCount(2)

  await search(page, '하루키')
  await expectCurrentPage(page, 1)
  await expect(getFavorites(page)).toHaveCount(10)
  await expect(getFavorites(page).first()).toContainText('하루키 12권')
  await expectFavoriteCount(page, 12)

  await getPageButton(page, '2페이지').click()
  await expectCurrentPage(page, 2)
  await expect(getFavorites(page)).toHaveCount(2)
  await expect(getFavoriteInput(page)).toHaveValue('하루키')

  // 1권, 10권, 11권, 12권이다.
  await search(page, '하루키 1')
  await expect(getFavorites(page)).toHaveCount(4)
  await expectFavoriteCount(page, 4)
  await expect(getPagination(page)).toBeHidden()
})

test('FAV-08-3 검색한 뒤 새로고침하면 같은 결과가 보이고, 뒤로 가면 전체와 빈 검색창이 보인다', async ({
  page,
}) => {
  await addThreeFavorites(page)
  await search(page, '바다')
  await expectTitles(page, [AFTERNOON.title, SEA.title])

  await page.reload()
  await expectTitles(page, [AFTERNOON.title, SEA.title])
  await expect(getFavoriteInput(page)).toHaveValue('바다')

  await page.goBack()
  await expectAll(page)
  await expect(getFavoriteInput(page)).toHaveValue('')
})

for (const blank of ['', '  ']) {
  test(`FAV-08-4 검색어를 '${blank}'로 바꾸고 Enter를 누르면 찜한 책 전체가 보인다`, async ({
    page,
  }) => {
    await addThreeFavorites(page)
    await search(page, '바다')
    await expectTitles(page, [AFTERNOON.title, SEA.title])
    await search(page, blank)
    await expectAll(page)
  })
}

test('FAV-08-5 찾은 책이 없으면 총 0건과 검색된 결과가 없다는 문구가 보이고 검색어가 남아 있다', async ({
  page,
}) => {
  await addThreeFavorites(page)
  await search(page, '고양이')
  await expectFavoriteCount(page, 0)
  await expect(getEmptyText(page)).toBeVisible()
  await expect(page.getByText('찜한 책이 없습니다.')).toBeHidden()
  await expect(getFavorites(page)).toHaveCount(0)
  await expect(getFavoriteInput(page)).toHaveValue('고양이')
})

test('FAV-08-6 찜한 책이 없거나 읽지 못하면 검색창이 보이지 않는다', async ({ page }) => {
  await page.goto('/favorites?query=바다&page=1')
  await expect(page.getByText('찜한 책이 없습니다.')).toBeVisible()
  await expect(getEmptyText(page)).toBeHidden()
  await expect(getFavoriteInput(page)).toBeHidden()

  await breakReading(page, Number.MAX_SAFE_INTEGER)
  await page.reload()
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getFavoriteInput(page)).toBeHidden()
})

test('찜 목록을 읽기 전에는 검색창과 건수의 글자가 보이지 않는다', async ({ page }) => {
  await page.addInitScript(() => {
    // 끝나지 않는 요청을 돌려준다.
    Object.assign(IDBFactory.prototype, { open: () => new EventTarget() })
  })
  await page.goto('/favorites')
  await expect(getFavoritesTitle(page)).toBeVisible()
  // 건수의 자리가 생겼으면 화면을 다 그린 것이다.
  await expect(page.getByRole('main').getByRole('status')).toHaveCount(1)
  await expect(getFavoriteInput(page)).toBeHidden()
  await expect(page.getByText('찜한 책', { exact: true })).toBeHidden()
})

test('FAV-08-7 찾은 책이 한 권일 때 찜을 해제하면 검색된 결과가 없다고 보이고, 검색어를 지우면 남은 책이 보인다', async ({
  page,
}) => {
  await addThreeFavorites(page)
  await search(page, 'JavaScript')
  await expectTitles(page, [JAVASCRIPT.title])
  await getFavorites(page).getByRole('button', { name: '찜하기' }).click()
  await expect(getEmptyText(page)).toBeVisible()
  await expectFavoriteCount(page, 0)
  await expect(getFavoriteInput(page)).toHaveValue('JavaScript')

  await search(page, '')
  await expectTitles(page, [AFTERNOON.title, SEA.title])
})

test('FAV-08-8 같은 검색어로 다시 Enter를 눌러도 뒤로 가기를 한 번 누르면 검색하기 전 화면이 보인다', async ({
  page,
}) => {
  await addThreeFavorites(page)
  await search(page, '바다')
  await expectTitles(page, [AFTERNOON.title, SEA.title])
  await getFavoriteInput(page).press('Enter')
  await search(page, ' 바다 ')
  await expectTitles(page, [AFTERNOON.title, SEA.title])

  await page.goBack()
  await expectAll(page)
})

test('FAV-08-9 찜한 책을 검색해도 도서 검색의 화면과 검색 기록은 그대로다', async ({
  page,
}) => {
  await addThreeFavorites(page)
  await search(page, '바다')
  await expectTitles(page, [AFTERNOON.title, SEA.title])

  await page.getByRole('link', { name: '도서 검색' }).click()
  await expect(getBooks(page)).toHaveCount(10)
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await getSearchInput(page).press('Enter')
  await expectHistory(page, ['하루키'])
})
