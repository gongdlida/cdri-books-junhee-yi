import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  expectDefaultCover,
  expectFavorite,
  getBook,
  getBooks,
  getBuyLink,
  getCover,
  getExpandButton,
  getHeart,
  getIntroduction,
  openTenBooks,
  readCoverBox,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { expectNoHorizontalScroll, readBox, toRgb } from '@/tests/e2e/helper'

for (const width of [1440, 768, 390, 320]) {
  test(`COMMON-13-1 화면 폭 ${width}px에서 긴 제목은 두 줄, 긴 저자와 출판사는 각각 한 줄 말줄임으로 보이고 버튼은 밀려나지 않는다`, async ({
    page,
  }) => {
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    const author = '이름이 아주 긴 저자 '.repeat(20).trim()
    const publisher = '이름이 아주 긴 출판사 '.repeat(20).trim()
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, { title, authors: [author], publisher })
    const [long, short] = [getBooks(page).nth(0), getBooks(page).nth(1)]

    const heading = getBook(page, title)
    expect((await readBox(heading)).height).toBe(48)
    expect(await heading.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(
      true,
    )
    for (const [longText, shortText] of [
      [long.getByText(author), short.getByText('무라카미 하루키, 양억관')],
      [long.getByText(publisher), short.getByText('민음사')],
    ] as const) {
      expect((await readBox(longText)).height).toBe((await readBox(shortText)).height)
      expect(await longText.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(
        true,
      )

      await expect(longText).toHaveCSS('text-overflow', 'ellipsis')
      // 제목이 길어도 저자와 출판사가 보여야 한다.
      expect((await readBox(longText)).width).toBeGreaterThan(80)
      // 행간보다 긴 글자의 아래쪽이 잘리지 않아야 한다.
      await expect(longText).toHaveCSS('overflow-y', 'visible')
    }
    expect(await readBox(getCover(long))).toMatchObject({ width: 48, height: 68 })

    const longLink = await readBox(getBuyLink(long))
    const shortLink = await readBox(getBuyLink(short))
    expect([longLink.x, longLink.width]).toEqual([shortLink.x, shortLink.width])
    expect(longLink.width).toBeGreaterThanOrEqual(120)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

for (const width of [1440, 768, 767, 390, 320]) {
  test(`COMMON-13-4 화면 폭 ${width}px에서 저자가 제목 아래에, 출판사가 저자 아래에 보이고 펼쳐도 같다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page)
    const book = getBooks(page).first()
    const expectOrder = async () => {
      const title = await readBox(getBook(page, '하루키 1권'))
      const author = await readBox(book.getByText('무라카미 하루키, 양억관'))
      const publisher = await readBox(book.getByText('민음사'))
      expect(author.x).toBe(title.x)
      expect(author.y).toBeGreaterThanOrEqual(title.y + title.height)
      expect(publisher.x).toBe(title.x)
      expect(publisher.y).toBeGreaterThanOrEqual(author.y + author.height)
    }

    await expectOrder()
    await getExpandButton(book).click()
    await expect(getIntroduction(page)).toBeVisible()
    await expectOrder()
  })
}

for (const width of [1440, 390, 320]) {
  test(`COMMON-13-5 화면 폭 ${width}px에서 저자가 많아 말줄임으로 보이는 책도 접힌 채로 출판사가 전부 보인다`, async ({
    page,
  }) => {
    const authors = Array.from({ length: 30 }, (_, index) => `저자 ${index + 1}`)
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, { authors })
    const book = getBooks(page).first()
    const isCut = (text: Locator) =>
      text.evaluate((node) => node.scrollWidth > node.clientWidth)

    expect(await isCut(book.getByText(authors.join(', ')))).toBe(true)
    const publisher = book.getByText('민음사')
    await expect(publisher).toBeInViewport({ ratio: 1 })
    expect(await isCut(publisher)).toBe(false)
  })
}

for (const width of [1440, 390]) {
  test(`COMMON-13-6 화면 폭 ${width}px에서 저자가 없는 책은 접었을 때와 펼쳤을 때 모두 제목 아래에 저자 정보 없음이 보이고 그 아래에 출판사가 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, { authors: [] })
    const [missing, credited] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    /** 제목의 왼쪽 위에서 잰 저자 자리와 출판사의 자리다. */
    const readPlaces = async (book: Locator, order: number, author: string) => {
      const title = await readBox(getBook(page, `하루키 ${order}권`))
      const [authorBox, publisherBox] = [
        await readBox(book.getByText(author, { exact: true })),
        await readBox(book.getByText('민음사')),
      ]
      expect(authorBox.y).toBeGreaterThanOrEqual(title.y + title.height)
      expect(publisherBox.y).toBeGreaterThanOrEqual(authorBox.y + authorBox.height)
      return [authorBox, publisherBox].map(({ x, y, height }) => ({
        x: x - title.x,
        y: y - title.y,
        height,
      }))
    }
    // 저자가 있는 책의 저자, 출판사와 자리가 같다.
    const expectSamePlaces = async () =>
      expect(await readPlaces(missing, 1, '저자 정보 없음')).toEqual(
        await readPlaces(credited, 2, '무라카미 하루키, 양억관'),
      )

    await expectSamePlaces()
    for (const book of [missing, credited]) {
      await getExpandButton(book).click()
      await waitForMotion(book)
    }
    await expect(getIntroduction(page)).toBeVisible()
    await expectSamePlaces()
  })
}

for (const width of [1440, 390]) {
  test(`COMMON-18-7 화면 폭 ${width}px에서 제목과 출판사가 없는 책은 접었을 때와 펼쳤을 때 모두 그 자리에 정보 없음이 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, { title: null, publisher: null })
    const [missing, full] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    const [title, publisher] = [
      getBook(page, '제목 정보 없음'),
      missing.getByText('출판사 정보 없음', { exact: true }),
    ]
    /** 책의 왼쪽 위에서 잰 글자의 자리다. */
    const readPlace = async (book: Locator, text: Locator) => {
      const [item, { x, y, height }] = [await readBox(book), await readBox(text)]
      return { x: x - item.x, y: y - item.y, height }
    }
    // 정보가 있는 책의 제목, 출판사와 자리가 같다.
    const expectSamePlaces = async () => {
      for (const [missingText, fullText] of [
        [title, getBook(page, '하루키 2권')],
        [publisher, full.getByText('민음사')],
      ] as const) {
        const place = await readPlace(missing, missingText)
        const expected = await readPlace(full, fullText)
        expect([place.x, place.height]).toEqual([expected.x, expected.height])
        // Firefox는 자리를 뺀 값에 아주 작은 오차가 있다.
        expect(place.y).toBeCloseTo(expected.y, 1)
      }
      await expect(title).toHaveCSS('color', toRgb('#6d7582'))
    }

    await expectSamePlaces()
    for (const book of [missing, full]) {
      await getExpandButton(book).click()
      await waitForMotion(book)
    }
    await expectSamePlaces()
  })
}

test('COMMON-18-8 정보가 하나도 없는 책은 정한 문구로 보이고 찜 버튼, 판매처 없음, 상세보기를 누를 수 없다', async ({
  page,
}) => {
  await openTenBooks(page, {
    thumbnail: null,
    title: null,
    authors: [],
    publisher: null,
    contents: null,
    price: null,
    salePrice: null,
    url: null,
  })
  const [empty, full] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  for (const text of ['제목', '저자', '출판사', '가격']) {
    await expect(empty.getByText(`${text} 정보 없음`, { exact: true })).toBeVisible()
  }
  await expectDefaultCover(empty, full)
  for (const name of ['찜하기', '판매처 없음', '상세보기']) {
    await expect(empty.getByRole('button', { name })).toBeDisabled()
  }
  // 나머지 책은 그대로 쓸 수 있다.
  await getHeart(page, 2).click()
  await expectFavorite(getHeart(page, 2), true)
  await expect(getExpandButton(full)).toBeEnabled()
})

for (const width of [1440, 768, 390, 320]) {
  test(`COMMON-13-2 화면 폭 ${width}px에서 긴 제목과 저자, 출판사도 펼치면 위에서부터 차례로 전부 보인다`, async ({
    page,
  }) => {
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    const author = '이름이 아주 긴 저자 '.repeat(20).trim()
    const publisher = '이름이 아주 긴 출판사 '.repeat(20).trim()
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, { title, authors: [author], publisher })
    const book = getBooks(page).first()
    await getExpandButton(book).click()
    await waitForMotion(book)

    for (const text of [
      getBook(page, title),
      book.getByText(author),
      book.getByText(publisher),
    ]) {
      expect((await readBox(text)).height).toBeGreaterThan(48)
      // 글꼴이 행간보다 커서 몇 px은 넘친다. 가려진 줄이 있으면 한 줄(22px)보다 많이 넘친다.
      const hidden = await text.evaluate((node) => ({
        height: node.scrollHeight - node.clientHeight,
        width: node.scrollWidth - node.clientWidth,
      }))
      expect(hidden.height).toBeLessThan(10)
      expect(hidden.width).toBe(0)
    }
    // 글이 길어져도 표지는 늘어나지 않고 맨 위에 있다.
    const coverBox = await readCoverBox(getCover(book))
    expect(coverBox).toMatchObject({ width: 193, height: 280 })
    expect(coverBox.y - (await readBox(book)).y).toBe(24)

    const titleBox = await readBox(getBook(page, title))
    const authorBox = await readBox(book.getByText(author))
    expect(authorBox.x).toBe(titleBox.x)
    expect(authorBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height)
    const publisherBox = await readBox(book.getByText(publisher))
    expect(publisherBox.x).toBe(titleBox.x)
    expect(publisherBox.y).toBeGreaterThanOrEqual(authorBox.y + authorBox.height)
    await expectNoHorizontalScroll(page, width)
  })
}

for (const width of [1440, 768]) {
  test(`COMMON-13-7 화면 폭 ${width}px에서 제목이 두 줄인 책과 한 줄인 책의 표지, 금액, 버튼의 자리가 같다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    await openTenBooks(page, { title })
    expect((await readBox(getBook(page, title))).height).toBe(48)

    const readPlaces = async (book: Locator) => {
      const { y: top } = await readBox(book)
      const boxes = await Promise.all(
        [
          getCover(book),
          book.getByText(/^[\d,]+원$/),
          getBuyLink(book),
          getExpandButton(book),
        ].map(readBox),
      )
      return boxes.map(({ y }) => y - top)
    }
    expect(await readPlaces(getBooks(page).nth(0))).toEqual(
      await readPlaces(getBooks(page).nth(1)),
    )
  })
}
