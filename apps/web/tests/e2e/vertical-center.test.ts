import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import {
  createBooks,
  createBrokenReply,
  createErrorReply,
  mockBookList,
} from '@/tests/e2e/book-list-api'
import { breakReading } from '@/tests/e2e/favorite-storage'
import {
  expectFavorite,
  getBook,
  getBookList,
  getBooks,
  getEmptyPicture,
  getEmptyText,
  getFailedText,
  getPagination,
  getRetryButton,
  search,
} from '@/tests/e2e/screen'

const getSearchTitle = (page: Page) => page.getByRole('heading', { name: '도서 검색' })

const getFavoritesTitle = (page: Page) =>
  page.getByRole('heading', { name: '내가 찜한 책' })

const getCount = (page: Page) => page.getByText('총 0건')

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

const readBottom = async (locator: Locator) => {
  const { y, height } = await readBox(locator)
  return y + height
}

/** 스크롤할 수 없으면 화면의 높이와 같다. */
const readPageHeight = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight)

type Area = {
  /** 남은 영역이 시작하는 높이. 위에 놓인 것의 아래 끝이다 */
  top: number
  first: Locator
  last: Locator
}

/** 위 여백은 남은 영역의 위 끝부터 first까지, 아래 여백은 last부터 페이지의 아래 끝까지다. */
const readGaps = async (page: Page, { top, first, last }: Area) => ({
  above: (await readBox(first)).y - top,
  below: (await readPageHeight(page)) - (await readBottom(last)),
})

/** 스크롤 없이 남은 영역의 세로 가운데에 있는지 확인한다. */
const expectCentered = async (page: Page, area: Area) => {
  const { above, below } = await readGaps(page, area)
  expect(below).toBeCloseTo(above, 0)
  expect(await readPageHeight(page)).toBe(page.viewportSize()?.height)
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test.describe(`화면 크기 ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport })

    test('APP-09-1 검색 전 화면에서 그림과 문구의 위아래 여백이 같다', async ({
      page,
    }) => {
      await page.goto('/')
      await expect(getEmptyText(page)).toBeVisible()
      await expectCentered(page, {
        top: await readBottom(getCount(page)),
        first: getEmptyPicture(page),
        last: getEmptyText(page),
      })
    })

    test('APP-09-1 검색 결과가 없을 때 그림과 문구의 위아래 여백이 같다', async ({
      page,
    }) => {
      await mockBookList(page, (request) => createBooks({ ...request, totalCount: 0 }))
      await page.goto('/?query=하루키')
      await expect(getEmptyText(page)).toBeVisible()
      await expectCentered(page, {
        top: await readBottom(getCount(page)),
        first: getEmptyPicture(page),
        last: getEmptyText(page),
      })
    })

    test('APP-09-1 찜한 책이 없을 때 그림과 문구의 위아래 여백이 같다', async ({
      page,
    }) => {
      await page.goto('/favorites')
      const text = page.getByText('찜한 책이 없습니다.')
      await expect(text).toBeVisible()
      await expectCentered(page, {
        top: await readBottom(getCount(page)),
        first: getEmptyPicture(page),
        last: text,
      })
    })

    test('APP-09-2 검색에 실패하면 안내의 위아래 여백이 같다', async ({ page }) => {
      await mockBookList(page, () => createErrorReply(400, 'INVALID_REQUEST'))
      await page.goto('/?query=하루키')
      await expect(getFailedText(page)).toBeVisible()
      // 실패하면 건수가 보이지 않아 검색창 아래부터 남은 영역이다.
      await expectCentered(page, {
        top: await readBottom(page.getByRole('search')),
        first: getFailedText(page),
        last: getRetryButton(page),
      })
    })

    test('APP-09-2 찜한 책을 불러오지 못하면 안내의 위아래 여백이 같다', async ({
      page,
    }) => {
      await breakReading(page, Number.MAX_SAFE_INTEGER)
      await page.goto('/favorites')
      const text = page.getByText('찜한 책을 불러오지 못했어요')
      await expect(text).toBeVisible()
      await expectCentered(page, {
        top: await readBottom(getFavoritesTitle(page)),
        first: text,
        last: getRetryButton(page),
      })
    })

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

test.describe('화면 크기 320×568', () => {
  test.use({ viewport: { width: 320, height: 568 } })

  test('APP-09-3 검색 전 화면에 스크롤이 없다', async ({ page }) => {
    await page.goto('/')
    await expect(getEmptyText(page)).toBeInViewport({ ratio: 1 })
    expect(await readPageHeight(page)).toBe(568)
  })
})

test.describe('책이 있는 화면', () => {
  const HEIGHTS = [900, 1600]

  test('APP-09-4 검색 결과는 화면이 높아져도 목록과 페이지 번호의 자리가 같다', async ({
    page,
  }) => {
    const readPlaces = async () => ({
      list: await readBox(getBookList(page)),
      pagination: await readBox(getPagination(page)),
    })

    // 마지막 페이지에는 책이 한 권뿐이라 화면이 남는다.
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.setViewportSize({ width: 1440, height: HEIGHTS[0] })
    await page.goto('/?query=하루키&page=3')
    await expect(getBook(page, '하루키 21권')).toBeVisible()
    const places = await readPlaces()

    await page.setViewportSize({ width: 1440, height: HEIGHTS[1] })
    expect(await readPlaces()).toEqual(places)
  })

  test('APP-09-4 내가 찜한 책은 화면이 높아져도 목록의 자리가 같다', async ({ page }) => {
    const list = page.getByRole('list', { name: '찜한 책' })

    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.setViewportSize({ width: 1440, height: HEIGHTS[0] })
    await page.goto('/?query=하루키')
    const heart = getBooks(page).first().getByRole('button', { name: '찜하기' })
    await heart.click()
    await expectFavorite(heart, true)
    await page.getByRole('link', { name: '내가 찜한 책' }).click()
    await expect(list.getByRole('listitem')).toHaveCount(1)
    const place = await readBox(list)

    await page.setViewportSize({ width: 1440, height: HEIGHTS[1] })
    expect(await readBox(list)).toEqual(place)
  })
})

test.describe('화면 크기 844×390', () => {
  test.use({ viewport: { width: 844, height: 390 } })

  test('APP-09-5 검색 전 화면의 그림과 문구 위아래에 36px씩 남고, 스크롤하면 문구까지 보인다', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(getEmptyPicture(page)).toBeVisible()
    const { above, below } = await readGaps(page, {
      top: await readBottom(getCount(page)),
      first: getEmptyPicture(page),
      last: getEmptyText(page),
    })
    expect(above).toBe(36)
    expect(below).toBe(36)

    await expect(getEmptyText(page)).not.toBeInViewport({ ratio: 1 })
    await page.mouse.wheel(0, 1000)
    await expect(getEmptyText(page)).toBeInViewport({ ratio: 1 })
  })
})
