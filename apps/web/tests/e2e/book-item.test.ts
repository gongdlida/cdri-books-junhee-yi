import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'

import { createBooks, mockBookList } from './book-list-api'
import { getBook, getBooks } from './screen'

const LIGHT_GREY = 'rgb(242, 244, 246)'

/** 첫 책의 값만 바꾼 검색 결과를 연다. */
const openBooks = async (page: Page, changed: Partial<Book> = {}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 10 })
    return {
      ...rest,
      books: books.map((book, index) => (index === 0 ? { ...book, ...changed } : book)),
    }
  })
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
}

const getBuyLink = (book: Locator) => book.getByRole('link', { name: '구매하기' })

/** 표지는 옆의 제목이 뜻을 전하는 그림이라 이름이 없다. */
const getCover = (book: Locator) => book.getByRole('presentation')

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

test('COMMON-06-1 구매하기를 누르면 새 탭에 도서 링크가 열리고 기존 탭은 그대로다', async ({
  page,
}) => {
  const url = 'https://book.example/detail?id=1'
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await openBooks(page, { url })
  const address = page.url()

  const opened = page.context().waitForEvent('page')
  await getBuyLink(getBooks(page).first()).click()
  await expect(await opened).toHaveURL(url)
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('APP-04-1 금액에 천 단위 쉼표와 원을 붙인다', async ({ page }) => {
  await openBooks(page, { price: 12000, salePrice: null })
  await expect(
    getBooks(page).first().getByText('12,000원', { exact: true }),
  ).toBeVisible()
})

test('COMMON-09-1 접힌 책에는 할인가가 보이고, 할인가가 없으면 정가가 보인다', async ({
  page,
}) => {
  await openBooks(page, { price: 20000, salePrice: null })
  await expect(getBooks(page).nth(0).getByText(/원$/)).toHaveText('20,000원')
  await expect(getBooks(page).nth(1).getByText(/원$/)).toHaveText('13,300원')
})

for (const salePrice of [0, -1, 20000, 20001]) {
  test(`COMMON-08-1 정가가 20000원이고 할인가가 ${salePrice}이면 할인가가 보이지 않는다`, async ({
    page,
  }) => {
    await openBooks(page, { price: 20000, salePrice })
    await expect(getBooks(page).first().getByText(/원$/)).toHaveText('20,000원')
  })
}

test('COMMON-14-2 표지를 불러오지 못하면 깨진 그림 없이 같은 크기의 빈 칸이 보인다', async ({
  page,
}) => {
  await openBooks(page, { thumbnail: '/no-such-cover.png' })
  const [broken, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  await expect(getCover(loaded)).toBeVisible()
  await expect(getCover(broken)).toHaveCount(0)

  const cover = await readBox(getCover(loaded))
  expect(cover).toMatchObject({ width: 48, height: 68 })
  // 빈 칸은 이름도 글자도 없어, 다른 책의 표지와 같은 자리의 색으로 찾는다.
  const offset = cover.y - (await readBox(loaded)).y
  const corners = [1, 67].map((y) => ({ x: cover.x + 1, y: offset + y }))
  const colors = await broken.evaluate(
    (item, points) =>
      points.map(({ x, y }) => {
        const found = document.elementFromPoint(x, item.getBoundingClientRect().y + y)
        return found && getComputedStyle(found).backgroundColor
      }),
    corners,
  )
  expect(colors).toEqual([LIGHT_GREY, LIGHT_GREY])

  expect((await readBox(broken)).height).toBe((await readBox(loaded)).height)
  const title = await readBox(getBook(page, '하루키 1권'))
  expect(title.x).toBe((await readBox(getBook(page, '하루키 2권'))).x)
})

for (const width of [1440, 768, 390, 320]) {
  test(`COMMON-13-1 화면 폭 ${width}px에서 긴 제목은 두 줄, 긴 저자는 한 줄 말줄임으로 보이고 버튼은 밀려나지 않는다`, async ({
    page,
  }) => {
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    const author = '이름이 아주 긴 저자 '.repeat(20).trim()
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page, { title, authors: [author] })
    const [long, short] = [getBooks(page).nth(0), getBooks(page).nth(1)]

    const heading = getBook(page, title)
    expect((await readBox(heading)).height).toBe(48)
    expect(await heading.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(
      true,
    )
    const authorText = long.getByText(author)
    const shortAuthorText = short.getByText('무라카미 하루키, 양억관')
    expect((await readBox(authorText)).height).toBe(
      (await readBox(shortAuthorText)).height,
    )
    expect(await authorText.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(
      true,
    )

    await expect(authorText).toHaveCSS('text-overflow', 'ellipsis')
    // 제목이 길어도 저자가 보여야 한다.
    expect((await readBox(authorText)).width).toBeGreaterThan(80)
    // 행간보다 긴 글자의 아래쪽이 잘리지 않아야 한다.
    await expect(authorText).toHaveCSS('overflow-y', 'visible')
    expect(await readBox(getCover(long))).toMatchObject({ width: 48, height: 68 })

    const longLink = await readBox(getBuyLink(long))
    const shortLink = await readBox(getBuyLink(short))
    expect([longLink.x, longLink.width]).toEqual([shortLink.x, shortLink.width])
    expect(longLink.width).toBeGreaterThanOrEqual(115)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

test('COMMON-13-3 화면이 넓을 때 제목이 짧으면 긴 저자가 남는 자리까지 보인다', async ({
  page,
}) => {
  const author = '이름이 아주 긴 저자 '.repeat(20).trim()
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBooks(page, { title: '짧은 제목', authors: [author] })
  const book = getBooks(page).first()

  const title = await readBox(getBook(page, '짧은 제목'))
  const authorBox = await readBox(book.getByText(author))
  const price = await readBox(book.getByText(/원$/))
  expect(title.height).toBe(24)
  expect(authorBox.x - (title.x + title.width)).toBeCloseTo(16, 0)
  // 금액 앞의 간격만 남는다.
  expect(price.x - (authorBox.x + authorBox.width)).toBeCloseTo(22, 0)
})
