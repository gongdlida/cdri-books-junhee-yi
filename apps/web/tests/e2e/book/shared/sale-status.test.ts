import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

import {
  expectFavorite,
  getBooks,
  getBuyLink,
  getCover,
  getExpandButton,
  getFavoritesTitle,
  getHeart,
  getSellerLink,
  openTenBooks,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { BLUE, readBox } from '@/tests/e2e/helper'

const getSaleStatus = (book: Locator) => book.getByText(/^(품절|절판)$/)

for (const saleStatus of ['품절', '절판'] as const) {
  test(`COMMON-19-1 ${saleStatus}된 책은 접었을 때와 펼쳤을 때 모두 표지의 가운데에 ${saleStatus}이 보이고, 판매처 확인을 누르면 새 탭에 도서 링크가 열린다`, async ({
    page,
  }) => {
    const url = 'https://book.example/detail?id=1'
    await page
      .context()
      .route('https://book.example/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '' }),
      )
    await openTenBooks(page, { saleStatus, url })
    const book = getBooks(page).first()

    const expectUnavailable = async () => {
      await expect(getSaleStatus(book)).toHaveText(saleStatus)
      // 표지의 그림을 덮는다. 그림은 비율이 120:174이고 칸의 가운데에 있다.
      const [status, cover] = [
        await readBox(getSaleStatus(book)),
        await readBox(getCover(book).first()),
      ]
      expect(status.height).toBeCloseTo(cover.height, 0)
      expect(status.width).toBeCloseTo((cover.height * 120) / 174, 0)
      expect(status.x + status.width / 2).toBeCloseTo(cover.x + cover.width / 2, 0)
      await expect(getBuyLink(book)).toHaveCount(0)
      await expect(getSellerLink(book)).toHaveCSS('color', BLUE)
      const opened = page.context().waitForEvent('page')
      await getSellerLink(book).click()
      const tab = await opened
      await expect(tab).toHaveURL(url)
      await tab.close()
    }

    await expectUnavailable()
    await getExpandButton(book).click()
    await waitForMotion(book)
    await expectUnavailable()
  })
}

for (const saleStatus of ['정상판매', '예약판매', undefined]) {
  test(`COMMON-19-2 판매 상태가 ${saleStatus ? `${saleStatus}인` : '없는'} 책은 표지에 판매 상태가 보이지 않고 버튼의 이름이 구매하기다`, async ({
    page,
  }) => {
    await openTenBooks(page, { saleStatus })
    const book = getBooks(page).first()
    await expect(getBuyLink(book)).toBeVisible()
    await expect(getSellerLink(book)).toHaveCount(0)
    await expect(book.getByText(/품절|절판|판매$/)).toHaveCount(0)
  })
}

for (const width of [1440, 390]) {
  test(`COMMON-19-3 화면 폭 ${width}px에서 같은 책이 품절되어도 다른 정보의 자리와 크기가 그대로다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const book = getBooks(page).first()

    const readPlaces = async (buyLink: Locator) => {
      const infos = [
        book,
        getCover(book).first(),
        getHeart(page, 1),
        book.getByRole('heading', { name: '하루키 1권' }),
        book.getByText('무라카미 하루키, 양억관'),
        book.getByText('민음사'),
        book.getByText('13,300원'),
        buyLink,
        getExpandButton(book),
      ]
      const collapsed = await Promise.all(infos.map(readBox))
      await getExpandButton(book).click()
      await waitForMotion(book)
      await page.evaluate(() => window.scrollTo(0, 0))
      return [...collapsed, ...(await Promise.all(infos.map(readBox)))]
    }

    await openTenBooks(page)
    const onSale = await readPlaces(getBuyLink(book))
    await page.unrouteAll()
    await openTenBooks(page, { saleStatus: '품절' })
    await expect(getSaleStatus(book)).toBeVisible()
    expect(await readPlaces(getSellerLink(book))).toEqual(onSale)
  })
}

test('COMMON-19-4 품절된 책을 찜하면 내가 찜한 책에는 품절이 보이지 않고 버튼의 이름이 구매하기다', async ({
  page,
}) => {
  await openTenBooks(page, { saleStatus: '품절' })
  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)
  await expect(getSaleStatus(getBooks(page).first())).toBeVisible()

  await page.getByRole('link', { name: '내가 찜한 책' }).click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  const favorite = page.getByRole('main').getByRole('listitem')
  await expect(favorite).toHaveCount(1)
  await expect(getBuyLink(favorite)).toBeVisible()
  await expect(getSaleStatus(favorite)).toHaveCount(0)

  // 저장된 찜을 다시 읽어도 같다.
  await page.reload()
  await expect(getBuyLink(favorite)).toBeVisible()
  await expect(getSaleStatus(favorite)).toHaveCount(0)
})

test('COMMON-19-5 표지와 구매 링크가 없는 품절된 책은 기본 표지 위에 품절이 보이고 버튼의 이름이 판매처 없음이다', async ({
  page,
}) => {
  await openTenBooks(page, { saleStatus: '품절', thumbnail: null, url: null })
  const book = getBooks(page).first()
  await expect(getCover(book)).toHaveCount(0)
  await expect(getSaleStatus(book)).toBeVisible()
  await expect(book.getByRole('button', { name: '판매처 없음' })).toBeDisabled()
  await expect(book.getByRole('link')).toHaveCount(0)
})
