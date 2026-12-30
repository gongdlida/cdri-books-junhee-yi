import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  createBrokenReply,
  createGate,
  expectInitialScreen,
  getBook,
  getFavoritesTitle,
  getSearchingText,
  getSearchInput,
  mockBookList,
  search,
} from '@/tests/e2e/book/helper'
import { expectCentered, getRetryButton, readBox } from '@/tests/e2e/helper'
import { getMenu, getUnexpectedErrorText, resetFromLogo } from '@/tests/e2e/shell/helper'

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
  await mockBookList(page, () => createBrokenReply())
  await page.goto('/?query=하루키')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
})

for (const viewport of [
  { width: 1280, height: 900 },
  { width: 320, height: 640 },
]) {
  test(`COMMON-17-2 화면 폭 ${viewport.width}px에서 헤더에 오류가 나도 안내가 가운데에 보이고, 다시 시도를 누르면 보던 화면이 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    // 내가 찜한 책에서 주소의 `query`를 읽는 것은 헤더뿐이다.
    await page.addInitScript(() => {
      const get = URLSearchParams.prototype.get
      URLSearchParams.prototype.get = function (name) {
        if (name === 'query') throw new Error('헤더를 그릴 수 없습니다.')
        return get.call(this, name)
      }
      Object.assign(window, {
        repairHeader: () => {
          URLSearchParams.prototype.get = get
        },
      })
    })
    await page.goto('/favorites')
    const text = getUnexpectedErrorText(page)
    await expect(text).toBeVisible()
    await expect(page).toHaveTitle('CERTICOS BOOKS')
    await expectCentered(page, { top: 0, first: text, last: getRetryButton(page) })

    await page.evaluate('window.repairHeader()')
    await getRetryButton(page).click()
    await expect(getFavoritesTitle(page)).toBeVisible()
    await expect(getMenu(page, '내가 찜한 책')).toBeVisible()
    await expect(text).toBeHidden()
  })
}

test('예상하지 못한 오류에서 다시 시도를 누르면 결과를 새로 받아온다', async ({
  page,
}) => {
  const gate = createGate()
  const requests = await mockBookList(page, async (request, attempt) => {
    if (attempt === 1) return createBrokenReply()
    await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await getRetryButton(page).click()

  await expect(getSearchingText(page)).toBeVisible()
  await expect(getUnexpectedErrorText(page)).toBeHidden()

  gate.open()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requests).toHaveLength(2)
})

test('예상하지 못한 오류에서 뒤로 가거나 다른 메뉴나 로고를 누르면 그 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.query === '오류'
      ? createBrokenReply()
      : createBooks({ ...request, totalCount: 21 }),
  )

  await page.goto('/')
  await search(page, '오류')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(/query=/)
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await page.goBack()
  await expectInitialScreen(page)

  await search(page, '오류')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await resetFromLogo(page)
  await expectInitialScreen(page)

  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await search(page, '오류')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await search(page, '오류')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

const getSearchTitle = (page: Page) => page.getByRole('heading', { name: '도서 검색' })

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test.describe(`화면 크기 ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('APP-09-2 없는 주소의 안내는 제목이 놓이는 자리부터 위아래 여백이 같다', async ({
      page,
    }) => {
      await page.goto('/')
      const { y: titleTop } = await readBox(getSearchTitle(page))

      await page.goto('/no-such-page')
      const text = page.getByText('페이지를 찾을 수 없어요')
      await expect(text).toBeVisible()
      await expectCentered(page, {
        top: titleTop,
        first: text,
        last: page.getByRole('link', { name: '도서 검색으로 가기' }),
      })
    })

    test('APP-09-2 예상하지 못한 오류의 안내는 제목이 놓이는 자리부터 위아래 여백이 같다', async ({
      page,
    }) => {
      await mockBookList(page, () => createBrokenReply())
      await page.goto('/')
      const { y: titleTop } = await readBox(getSearchTitle(page))

      await search(page, '하루키')
      const text = page.getByText('화면을 불러오지 못했어요')
      await expect(text).toBeVisible()
      await expectCentered(page, {
        top: titleTop,
        first: text,
        last: getRetryButton(page),
      })
    })
  })
}
