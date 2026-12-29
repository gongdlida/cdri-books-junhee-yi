import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  createBooks,
  createBrokenReply,
  createErrorReply,
  expectCurrentPage,
  expectFavorite,
  expectInitialScreen,
  getBook,
  getBookList,
  getBooks,
  getEmptyText,
  getFailedText,
  getFavoritesTitle,
  getPageButton,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { getBackButton, getRetryButton, readBox } from '@/tests/e2e/helper'
import {
  getDialogButton,
  getLogo,
  getMenu,
  getResetDialog,
  getUnexpectedErrorText,
} from '@/tests/e2e/shell/helper'

test.describe('화면 폭 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('APP-05-1 가로 스크롤 없이 모든 기능을 쓸 수 있다', async ({ page }) => {
    const expectNoHorizontalScroll = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320)

    await mockBookList(page, (request) => {
      if (request.query === '오류') return createBrokenReply()
      if (request.page === 50) return createErrorReply(502, 'UPSTREAM_FAILED')
      const { books, ...rest } = createBooks({ ...request, totalCount: 12345 })
      const longTitle = 'Pneumonoultramicroscopicsilicovolcanoconiosis'
      return {
        ...rest,
        books: books.map((book, index) =>
          index === 0 ? { ...book, title: longTitle } : book,
        ),
      }
    })

    await page.goto('/')
    await expect(getEmptyText(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await search(page, '하루키')
    await expect(getBooks(page)).toHaveCount(10)
    await expectNoHorizontalScroll()

    await page.goto('/?query=하루키&page=48')
    await expectCurrentPage(page, 48)
    await expectNoHorizontalScroll()
    await getPageButton(page, '다음').click()
    await expect(getBook(page, '하루키 482권')).toBeVisible()

    await getPageButton(page, '다음').click()
    await expect(getFailedText(page)).toBeVisible()
    await expect(getRetryButton(page)).toBeVisible()
    await expect(getBackButton(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await getMenu(page, '내가 찜한 책').click()
    await expect(getFavoritesTitle(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await getMenu(page, '도서 검색').click()
    await expect(getSearchInput(page)).toHaveValue('하루키')

    await getLogo(page).click()
    await expect(getResetDialog(page)).toBeVisible()
    await expectNoHorizontalScroll()
    await getDialogButton(page, '초기화').click()
    await expectInitialScreen(page)

    await search(page, '오류')
    await expect(getUnexpectedErrorText(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await page.goto('/no-such-page')
    await expect(page.getByText('페이지를 찾을 수 없어요')).toBeVisible()
    await expectNoHorizontalScroll()
  })
})

for (const width of [1440, 1920]) {
  test(`APP-05-3 화면 폭 ${width}px에서 검색창과 목록은 960px을 넘지 않고, 로고와 메뉴는 목록의 양 끝에 맞는다`, async ({
    page,
  }) => {
    const expectHeaderAligned = async (list: Locator) => {
      const { x: left, width: listWidth } = await readBox(list)
      expect(listWidth).toBe(960)
      expect((await readBox(getLogo(page))).x).toBeCloseTo(left, 0)
      const menu = await readBox(getMenu(page, '내가 찜한 책'))
      expect(menu.x + menu.width).toBeCloseTo(left + listWidth, 0)
    }

    await page.setViewportSize({ width, height: 1080 })
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키')
    await expect(getBooks(page)).toHaveCount(10)
    expect((await readBox(page.getByRole('search'))).width).toBeLessThanOrEqual(960)
    await expectHeaderAligned(getBookList(page))

    const heart = getBooks(page).first().getByRole('button', { name: '찜하기' })
    await heart.click()
    await expectFavorite(heart, true)
    await getMenu(page, '내가 찜한 책').click()
    await expect(getFavoritesTitle(page)).toBeVisible()
    await expectHeaderAligned(page.getByRole('list', { name: '찜한 책' }))
  })
}
