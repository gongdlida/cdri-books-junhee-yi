import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import { createBooks, mockBookList, serverError } from './book-list-api'
import {
  book,
  bookList,
  books,
  emptyText,
  expectCurrentPage,
  failedText,
  pageButton,
  search,
  searchInput,
} from './screen'

const BLUE = 'rgb(72, 128, 238)'

const menu = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '메뉴' }).getByRole('link', { name })

const logo = (page: Page) => page.getByRole('link', { name: 'CERTICOS BOOKS' })

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

const expectInitialScreen = async (page: Page) => {
  await expect(page).toHaveURL('/')
  await expect(searchInput(page)).toHaveValue('')
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(emptyText(page)).toBeVisible()
}

test('COMMON-01-1 현재 페이지의 메뉴에만 밑줄이 보인다', async ({ page }) => {
  const expectUnderlined = async (current: string, other: string) => {
    await expect(menu(page, current)).toHaveCSS('border-bottom-color', BLUE)
    await expect(menu(page, other)).not.toHaveCSS('border-bottom-color', BLUE)
  }

  await page.goto('/')
  await expectUnderlined('도서 검색', '내가 찜한 책')
  await menu(page, '내가 찜한 책').click()
  await expect(page).toHaveURL('/favorites')
  await expectUnderlined('내가 찜한 책', '도서 검색')
})

test('COMMON-01-2 도서 검색을 누르면 검색 전 화면이 보이고, 뒤로 가면 이전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  const favoritesTitle = page.getByRole('heading', { name: '내가 찜한 책' })

  await page.goto('/favorites')
  await menu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await page.goBack()
  await expect(favoritesTitle).toBeVisible()

  await page.goto('/?query=하루키')
  await expect(book(page, '하루키 1권')).toBeVisible()
  await menu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await page.goBack()
  await expect(book(page, '하루키 1권')).toBeVisible()
  await expect(searchInput(page)).toHaveValue('하루키')
})

test('COMMON-02-1 로고를 누르면 검색 전 화면이 보인다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(book(page, '하루키 11권')).toBeVisible()
  await logo(page).click()
  await expectInitialScreen(page)

  await page.goto('/favorites')
  await logo(page).click()
  await expectInitialScreen(page)
})

test('COMMON-15-1 두 페이지의 탭 제목이 서로 다르고 페이지 이름으로 시작한다', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('도서 검색 | CERTICOS BOOKS')
  await menu(page, '내가 찜한 책').click()
  await expect(page).toHaveTitle('내가 찜한 책 | CERTICOS BOOKS')
})

test('COMMON-16-1 없는 주소로 접속하면 안내가 보이고, 버튼을 누르면 도서 검색으로 이동한다', async ({
  page,
}) => {
  const response = await page.goto('/no-such-page')
  expect(response?.status()).toBe(404)
  await expect(page.getByText('페이지를 찾을 수 없어요')).toBeVisible()
  await page.getByRole('link', { name: '도서 검색으로 가기' }).click()
  await expectInitialScreen(page)
})

test('COMMON-17-1 예상하지 못한 오류가 나면 안내와 다시 시도가 보인다', async ({
  page,
}) => {
  // 약속한 모양이 아닌 응답이 오면 화면을 그리다 실패한다.
  await mockBookList(page, () => ({ body: { totalCount: 1, lastPage: 1 } }))
  await page.goto('/?query=하루키')
  await expect(page.getByText('화면을 불러오지 못했어요')).toBeVisible()
  await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible()
})

test.describe('화면 폭 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('APP-05-1 가로 스크롤 없이 모든 기능을 쓸 수 있다', async ({ page }) => {
    const expectNoHorizontalScroll = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320)

    await mockBookList(page, (request) => {
      if (request.query === '실패') return serverError
      const reply = createBooks({ ...request, totalCount: 12345 })
      for (const listed of reply.body.books.slice(0, 1)) {
        listed.title = 'Pneumonoultramicroscopicsilicovolcanoconiosis'
      }
      return reply
    })

    await page.goto('/')
    await expect(emptyText(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await search(page, '하루키')
    await expect(books(page)).toHaveCount(10)
    await expectNoHorizontalScroll()

    await page.goto('/?query=하루키&page=48')
    await expectCurrentPage(page, 48)
    await expectNoHorizontalScroll()
    await pageButton(page, '다음').click()
    await expect(book(page, '하루키 482권')).toBeVisible()

    await page.goto('/?query=실패')
    await expect(failedText(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await menu(page, '내가 찜한 책').click()
    await expect(page).toHaveURL('/favorites')
    await expectNoHorizontalScroll()

    await page.goto('/no-such-page')
    await expectNoHorizontalScroll()
  })
})

test.describe('화면 폭 1920px', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  test('APP-05-2 헤더는 1200px, 검색창과 목록은 960px을 넘지 않는다', async ({
    page,
  }) => {
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키')
    await expect(books(page)).toHaveCount(10)

    expect((await readBox(page.getByRole('banner'))).width).toBe(1200)
    expect((await readBox(page.getByRole('search'))).width).toBeLessThanOrEqual(960)
    expect((await readBox(bookList(page))).width).toBeLessThanOrEqual(960)
  })
})

test('APP-06-1 767px이면 모바일 배치로, 768px이면 데스크톱 배치로 보인다', async ({
  page,
}) => {
  const isMenuBelowLogo = async () => {
    const logoBox = await readBox(logo(page))
    const menuBox = await readBox(menu(page, '도서 검색'))
    return menuBox.y >= logoBox.y + logoBox.height
  }

  await page.setViewportSize({ width: 767, height: 800 })
  await page.goto('/')
  expect(await isMenuBelowLogo()).toBe(true)
  await page.setViewportSize({ width: 768, height: 800 })
  expect(await isMenuBelowLogo()).toBe(false)
})
