import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  getBook,
  getBooks,
  getBuyLink,
  getExpandButton,
  getIntroduction,
  openTenBooks,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { readBox } from '@/tests/e2e/helper'

/** 가격이 없는 책은 `구매하기` 대신 이 이름이다. */
const getSellerLink = (book: Locator) => book.getByRole('link', { name: '판매처 확인' })

/** 구매 링크가 없는 책은 링크 대신 누를 수 없는 버튼이다. */
const getNoSellerButton = (book: Locator) =>
  book.getByRole('button', { name: '판매처 없음' })

/** Kakao는 정가가 없는 책의 할인가를 -1로 준다. */
const NO_PRICE = { price: null, salePrice: -1 }

test('COMMON-06-1 구매하기를 누르면 새 탭에 도서 링크가 열리고 기존 탭은 그대로다', async ({
  page,
}) => {
  const url = 'https://book.example/detail?id=1'
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await openTenBooks(page, { url })
  const address = page.url()

  const opened = page.context().waitForEvent('page')
  await getBuyLink(getBooks(page).first()).click()
  await expect(await opened).toHaveURL(url)
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('COMMON-06-2 가격이 없는 책은 접었을 때와 펼쳤을 때 모두 버튼의 이름이 판매처 확인이고, 누르면 새 탭에 도서 링크가 열린다', async ({
  page,
}) => {
  const url = 'https://book.example/detail?id=1'
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await openTenBooks(page, { ...NO_PRICE, url })
  const book = getBooks(page).first()
  const address = page.url()

  const expectSellerLink = async () => {
    await expect(getBuyLink(book)).toHaveCount(0)
    const opened = page.context().waitForEvent('page')
    await getSellerLink(book).click()
    const tab = await opened
    await expect(tab).toHaveURL(url)
    await tab.close()
    await expect(page).toHaveURL(address)
  }

  await expectSellerLink()
  await getExpandButton(book).click()
  await waitForMotion(book)
  await expectSellerLink()
  // 가격이 있는 책의 버튼은 그대로다.
  await expect(getBuyLink(getBooks(page).nth(1))).toBeVisible()
  await expect(getSellerLink(getBooks(page).nth(1))).toHaveCount(0)
})

for (const { width, name, changed, getSeller } of [1440, 768].flatMap((width) => [
  { width, name: '판매처 확인', changed: NO_PRICE, getSeller: getSellerLink },
  { width, name: '판매처 없음', changed: { url: null }, getSeller: getNoSellerButton },
])) {
  test(`COMMON-06-3 화면 폭 ${width}px에서 ${name}이 있는 책과 구매하기가 있는 책의 접힌 버튼 자리와 폭이 같다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, changed)
    const [missing, priced] = [getBooks(page).nth(0), getBooks(page).nth(1)]

    const seller = await readBox(getSeller(missing))
    const buy = await readBox(getBuyLink(priced))
    expect([seller.x, seller.width]).toEqual([buy.x, buy.width])
    expect(seller.width).toBeGreaterThanOrEqual(120)
    const [missingDetail, pricedDetail] = [
      await readBox(getExpandButton(missing)),
      await readBox(getExpandButton(priced)),
    ]
    expect([missingDetail.x, missingDetail.width]).toEqual([
      pricedDetail.x,
      pricedDetail.width,
    ])
    expect(missingDetail.width).toBe(seller.width)
    // 이름이 잘리지 않고 한 줄에 모두 보인다.
    expect(seller.height).toBe(buy.height)
    expect(
      await getSeller(missing).evaluate((link) => link.scrollWidth <= link.clientWidth),
    ).toBe(true)
  })
}

for (const width of [1440, 390]) {
  for (const [name, changed] of [
    ['구매 링크가 없는 책은', { url: null }],
    ['구매 링크와 가격이 모두 없는 책도', { ...NO_PRICE, url: null }],
  ] as const) {
    test(`COMMON-06-4 화면 폭 ${width}px에서 ${name} 접었을 때와 펼쳤을 때 모두 판매처 없음이 보이고 누를 수 없다`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await openTenBooks(page, changed)
      const book = getBooks(page).first()
      const expectNoSeller = async () => {
        await expect(getNoSellerButton(book)).toBeVisible()
        await expect(getNoSellerButton(book)).toBeDisabled()
        await expect(book.getByRole('link')).toHaveCount(0)
      }

      await expectNoSeller()
      await getExpandButton(book).click()
      await waitForMotion(book)
      await expect(getIntroduction(page)).toBeVisible()
      await expectNoSeller()
    })
  }
}

test('APP-04-1 금액에 천 단위 쉼표와 원을 붙인다', async ({ page }) => {
  await openTenBooks(page, { price: 12000, salePrice: null })
  await expect(
    getBooks(page).first().getByText('12,000원', { exact: true }),
  ).toBeVisible()
})

test('COMMON-09-1 접힌 책에는 할인가가 보이고, 할인가가 없으면 정가가 보인다', async ({
  page,
}) => {
  await openTenBooks(page, { price: 20000, salePrice: null })
  await expect(getBooks(page).nth(0).getByText(/원$/)).toHaveText('20,000원')
  await expect(getBooks(page).nth(1).getByText(/원$/)).toHaveText('13,300원')
})

for (const width of [1440, 390]) {
  test(`COMMON-09-2 화면 폭 ${width}px에서 가격이 없는 책은 접혀 있을 때 금액 자리에 가격 정보 없음이 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, NO_PRICE)
    const [missing, priced] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    const text = missing.getByText('가격 정보 없음', { exact: true })
    await expect(text).toBeVisible()
    await expect(missing.getByText(/원$/)).toHaveCount(0)

    /** 책의 왼쪽 위에서 잰 글자의 자리다. */
    const readPlace = async (book: Locator, amount: Locator) => {
      const [item, box] = [await readBox(book), await readBox(amount)]
      return {
        left: box.x - item.x,
        right: box.x + box.width - item.x,
        top: box.y - item.y,
        middle: box.y + box.height / 2 - item.y,
      }
    }
    const [shown, expected] = [
      await readPlace(missing, text),
      await readPlace(priced, priced.getByText(/원$/)),
    ]
    if (width >= 768) {
      // 금액처럼 버튼 왼쪽에 오른쪽 끝을 맞추고 줄의 세로 가운데에 둔다.
      expect(Math.abs(shown.right - expected.right)).toBeLessThan(1)
      expect(Math.abs(shown.middle - expected.middle)).toBeLessThan(1)
    } else {
      // 금액처럼 출판사 아래에 왼쪽 끝을 맞춘다.
      expect([shown.left, shown.top]).toEqual([expected.left, expected.top])
    }
  })
}

test('COMMON-09-2 정가가 없으면 할인가만 있어도 금액 대신 가격 정보 없음이 보인다', async ({
  page,
}) => {
  await openTenBooks(page, { price: null, salePrice: 13300 })
  const book = getBooks(page).first()
  await expect(book.getByText('가격 정보 없음', { exact: true })).toBeVisible()
  await expect(book.getByText(/원$/)).toHaveCount(0)
})

for (const salePrice of [0, -1, 20000, 20001]) {
  test(`COMMON-08-1 정가가 20000원이고 할인가가 ${salePrice}이면 할인가가 보이지 않는다`, async ({
    page,
  }) => {
    await openTenBooks(page, { price: 20000, salePrice })
    await expect(getBooks(page).first().getByText(/원$/)).toHaveText('20,000원')
  })
}

test('COMMON-07-1 할인가가 없는 책을 펼치면 할인가라는 글자가 없고 원가에 취소선이 없다', async ({
  page,
}) => {
  await openTenBooks(page, { price: 20000, salePrice: null })
  const book = getBooks(page).first()
  await getExpandButton(book).click()
  await expect(book.getByText('원가', { exact: true })).toBeVisible()
  await expect(book.getByText('할인가')).toHaveCount(0)
  const price = book.getByText('20,000원', { exact: true })
  await expect(price).toBeVisible()
  await expect(price).toHaveCSS('text-decoration-line', 'none')
})

test('COMMON-07-3 할인가가 있는 책을 펼치면 원가에 취소선이 있고 그 아래에 할인가가 보인다', async ({
  page,
}) => {
  await openTenBooks(page, { price: 20000, salePrice: 18000 })
  const book = getBooks(page).first()
  await getExpandButton(book).click()
  const price = book.getByText('20,000원', { exact: true })
  const salePrice = book.getByText('18,000원', { exact: true })
  await expect(price).toHaveCSS('text-decoration-line', 'line-through')
  await expect(book.getByText('할인가', { exact: true })).toBeVisible()
  await expect(salePrice).toHaveCSS('text-decoration-line', 'none')

  const priceBox = await readBox(price)
  expect((await readBox(salePrice)).y).toBeGreaterThanOrEqual(
    priceBox.y + priceBox.height,
  )
})

for (const width of [1440, 390]) {
  test(`COMMON-07-4 화면 폭 ${width}px에서 가격이 없는 책을 펼치면 가격 정보 없음이 보이고 원가, 할인가, 0원은 보이지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, NO_PRICE)
    const book = getBooks(page).first()
    await getExpandButton(book).click()
    await waitForMotion(book)

    const text = book.getByText('가격 정보 없음', { exact: true })
    await expect(text).toHaveCount(1)
    await expect(text).toBeVisible()
    await expect(book.getByText('원가')).toHaveCount(0)
    await expect(book.getByText('할인가')).toHaveCount(0)
    await expect(book.getByText(/원$/)).toHaveCount(0)

    // 원가와 할인가의 자리에 오른쪽 끝을 버튼에 맞춰 둔다.
    const [textBox, link, detail] = [
      await readBox(text),
      await readBox(getSellerLink(book)),
      await readBox(getExpandButton(book)),
    ]
    expect(Math.abs(textBox.x + textBox.width - (detail.x + detail.width))).toBeLessThan(
      1,
    )
    if (width >= 768) {
      expect(textBox.y + textBox.height).toBeLessThanOrEqual(link.y)
    } else {
      // 버튼은 화면 아래에 붙어 있어, 책 소개 아래에 있는지를 본다.
      const introduction = await readBox(getIntroduction(page))
      expect(textBox.y).toBeGreaterThanOrEqual(introduction.y + introduction.height)
    }
  })
}
