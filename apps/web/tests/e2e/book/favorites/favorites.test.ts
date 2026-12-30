import { join } from 'node:path'

import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import {
  breakReading,
  createBooks,
  expectCurrentPage,
  expectDefaultCover,
  expectFavorite,
  getBook,
  getBooks,
  getPageButton,
  getPagination,
  mockBookList,
  openSearch,
  slowDownOpening,
  slowDownSaving,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { expectAtTop, getBackButton, getRetryButton } from '@/tests/e2e/helper'
import { getMenu } from '@/tests/e2e/shell/helper'

/** 검색 결과는 21권이고, 책의 id는 `하루키-1`부터다. changed로 모든 책의 값을 바꾼다. */
const mockBooks = (page: Page, readChanged: () => Partial<Book> = () => ({})) =>
  mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return { ...rest, books: books.map((book) => ({ ...book, ...readChanged() })) }
  })

const getFavoriteList = (page: Page) => page.getByRole('list', { name: '찜한 책' })

const getFavorites = (page: Page) => getFavoriteList(page).getByRole('listitem')

const getFavorite = (page: Page, order: number) =>
  getFavorites(page).filter({ has: getBook(page, `하루키 ${order}권`) })

const openFavorites = async (page: Page) => {
  await getMenu(page, '내가 찜한 책').click()
  await expect(page.getByRole('heading', { name: '내가 찜한 책' })).toBeVisible()
}

const goToSearch = async (page: Page) => {
  await getMenu(page, '도서 검색').click()
  await expect(getBooks(page)).toHaveCount(10)
}

const getHeart = (books: Locator, order: number) =>
  books.nth(order - 1).getByRole('button', { name: '찜하기' })

const toggleHeart = async (page: Page, order: number, expected: boolean) => {
  await getHeart(getBooks(page), order).click()
  await expectFavorite(getHeart(getBooks(page), order), expected)
}

/** 검색 결과에서 1권부터 차례로 찜하고 찜 목록을 연다. 나중에 찜한 책이 위에 보인다. */
const addFavorites = async (page: Page, count: number) => {
  await openSearch(page)
  for (let order = 1; order <= count; order += 1) {
    if (order === 11) {
      await getPageButton(page, '2페이지').click()
      await expect(getBook(page, '하루키 11권')).toBeVisible()
    }
    await toggleHeart(page, order > 10 ? order - 10 : order, true)
  }
  await openFavorites(page)
  await expectCount(page, count)
}

const removeFavorite = (page: Page, order: number) =>
  getFavorite(page, order).getByRole('button', { name: '찜하기' }).click()

const expectCount = (page: Page, count: number) =>
  expect(page.getByRole('main').getByRole('status')).toHaveText(`총 ${count}건`)

/** 목록에 이 순번의 책만 이 순서로 보이는지 확인한다. */
const expectOrders = (page: Page, orders: number[]) =>
  expect(getFavorites(page).getByRole('heading', { level: 2 })).toHaveText(
    orders.map((order) => `하루키 ${order}권`),
  )

const getEmptyText = (page: Page) => page.getByText('찜한 책이 없습니다.')

const getFailedText = (page: Page) => page.getByText('찜한 책을 불러오지 못했어요')

const expectFailed = async (page: Page) => {
  await expect(getFailedText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
  await expect(getEmptyText(page)).toBeHidden()
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getPagination(page)).toBeHidden()
}

/** 다음에 여는 화면부터 저장소를 열지 못하게 한다. 돌려준 함수를 부르면 그때부터 열린다. */
const breakOpening = async (page: Page) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (name, version) {
      // 이미 있는 저장소보다 낮은 버전으로 열면 브라우저가 실패를 알린다.
      return open.call(this, name, 'isOpeningFixed' in window ? version : 1)
    }
  })
  return () => page.evaluate(() => Object.assign(window, { isOpeningFixed: true }))
}

/** 앞으로 여는 화면에서 이 글자가 잠깐이라도 보였는지 모은다. */
const watchTexts = async (page: Page, texts: string[]) => {
  await page.addInitScript((watched) => {
    const seen = new Set<string>()
    new MutationObserver(() => {
      const shown = document.body?.innerText ?? ''
      for (const text of watched) if (shown.includes(text)) seen.add(text)
    }).observe(document, { subtree: true, childList: true, characterData: true })
    Object.assign(window, { readSeenTexts: () => [...seen] })
  }, texts)
  return () => page.evaluate('window.readSeenTexts()')
}

test('FAV-01-1 찜한 책이 없으면 찜한 책이 없습니다.와 총 0건이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await expect(getEmptyText(page)).toBeVisible()
  await expect(page.getByRole('main').getByText('찜한 책', { exact: true })).toBeVisible()
  await expectCount(page, 0)
  await expect(getPagination(page)).toBeHidden()
})

test('FAV-01-2 COMMON-10-1 검색 결과에서 찜한 책이 이 페이지에 보이고 총 건수가 1 늘어난다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 1)
  await expectOrders(page, [1])

  await goToSearch(page)
  await toggleHeart(page, 2, true)
  await openFavorites(page)
  await expectCount(page, 2)
  await expectOrders(page, [2, 1])
})

test('FAV-01-3 찜한 책이 있으면 읽는 데 오래 걸려도 총 0건과 빈 상태가 잠깐이라도 보이지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 1)

  await slowDownOpening(page)
  const readSeen = await watchTexts(page, ['총 0건', '찜한 책이 없습니다.', '총 1건'])
  await page.reload()
  await expectCount(page, 1)
  await expectOrders(page, [1])
  expect(await readSeen()).toEqual(['총 1건'])
})

test('FAV-01-4 찜 목록을 읽지 못하면 빈 상태가 아니라 오류가 보이고, 다시 시도해서 읽으면 목록이 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 2)

  // 처음 읽을 때와 한 번 더 읽을 때만 실패한다.
  await breakReading(page, 2)
  const readSeen = await watchTexts(page, ['총 0건', '찜한 책이 없습니다.'])
  await page.reload()
  await expectFailed(page)

  await getRetryButton(page).click()
  await expectOrders(page, [2, 1])
  await expectCount(page, 2)
  await expect(getFailedText(page)).toBeHidden()
  expect(await readSeen()).toEqual([])
})

test('FAV-01-4 저장소를 열지 못하면 오류가 보이고, 열 수 있게 된 뒤 다시 시도하면 목록이 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 2)

  const fixOpening = await breakOpening(page)
  await page.reload()
  await expectFailed(page)

  await fixOpening()
  await getRetryButton(page).click()
  await expectOrders(page, [2, 1])
  await expectCount(page, 2)
  await expect(getFailedText(page)).toBeHidden()
})

test('저장소를 열지 못했어도 열 수 있게 된 뒤에는 새로고침하지 않고 찜할 수 있다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 1)

  const fixOpening = await breakOpening(page)
  await openSearch(page)
  // 찜한 책이 빈 하트로 보이면 저장소를 열지 못한 것이다.
  await expectFavorite(getHeart(getBooks(page), 1), false)

  await fixOpening()
  await toggleHeart(page, 2, true)
  // 저장한 뒤에 찜을 다시 읽어 전에 찜한 책도 채워진다.
  await expectFavorite(getHeart(getBooks(page), 1), true)

  const otherTab = await page.context().newPage()
  await otherTab.goto('/favorites')
  await expectOrders(otherTab, [2, 1])
})

test('FAV-01-4 찜을 읽지 못한 채 누른 하트를 저장하지 못한 뒤에 열어도 빈 상태가 아니라 오류가 보인다', async ({
  page,
}) => {
  await breakReading(page, Number.MAX_SAFE_INTEGER)
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await mockBooks(page)
  await openSearch(page)
  const heart = getHeart(getBooks(page), 1)
  await expectFavorite(heart, false)
  await heart.click()
  await expectFavorite(heart, true)
  await expectFavorite(heart, false)
  // 저장하지 못한 뒤 다시 읽는 것까지 실패하기를 기다린다. 읽기는 1초 뒤에 한 번 더 시도한다.
  await page.waitForTimeout(1500)

  await openFavorites(page)
  await expectFailed(page)
})

test('FAV-01-4 주소로 바로 열었다가 읽지 못하면 다시 시도만 보인다', async ({ page }) => {
  await breakReading(page, Number.MAX_SAFE_INTEGER)
  await page.goto('/favorites')
  await expectFailed(page)
  await expect(getBackButton(page)).toBeHidden()
})

test('FAV-01-6 다른 화면에서 들어왔다가 읽지 못하면 다시 시도 다음에 뒤로 가기가 보이고, 누르면 이전 화면이 보인다', async ({
  page,
}) => {
  await breakReading(page, Number.MAX_SAFE_INTEGER)
  await mockBooks(page)
  await openSearch(page)
  await openFavorites(page)
  await expectFailed(page)
  await expect(page.getByRole('main').getByRole('button')).toHaveText([
    '다시 시도',
    '뒤로 가기',
  ])

  await getBackButton(page).click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('FAV-02-1 FAV-02-2 찜한 시점의 금액이 보이고, 해제했다가 다시 찜하면 그 시점의 금액으로 바뀐다', async ({
  page,
}) => {
  let salePrice = 13300
  await mockBooks(page, () => ({ salePrice }))
  await addFavorites(page, 1)
  await expect(getFavorite(page, 1)).toContainText('13,300원')

  salePrice = 9900
  await openSearch(page)
  await expect(getBooks(page).first()).toContainText('9,900원')
  await openFavorites(page)
  await expect(getFavorite(page, 1)).toContainText('13,300원')

  await goToSearch(page)
  await toggleHeart(page, 1, false)
  await toggleHeart(page, 1, true)
  await openFavorites(page)
  await expect(getFavorite(page, 1)).toContainText('9,900원')
})

test('검색 결과의 출판사가 바뀌어도 찜한 책에는 찜한 시점의 출판사가 보이고, 새로고침하고 펼쳐도 같다', async ({
  page,
}) => {
  let publisher = '민음사'
  await mockBooks(page, () => ({ publisher }))
  await addFavorites(page, 1)
  const getPublisher = () => getFavorite(page, 1).getByText('민음사', { exact: true })
  await expect(getPublisher()).toBeVisible()

  publisher = '문학동네'
  await openSearch(page)
  await expect(getBooks(page).first().getByText('문학동네')).toBeVisible()
  await openFavorites(page)
  await expect(getPublisher()).toBeVisible()

  await page.reload()
  await expect(getPublisher()).toBeVisible()
  await getFavorite(page, 1).getByRole('button', { name: '상세보기' }).click()
  await expect(getPublisher()).toBeVisible()
})

test('FAV-03-1 브라우저를 다시 열어도 찜한 책이 남아 있다', async ({
  playwright,
  browserName,
  baseURL,
}, testInfo) => {
  const openBrowser = async () => {
    const context = await playwright[browserName].launchPersistentContext(
      // Linux의 WebKit은 한글이 든 폴더를 열지 못해, 테스트 이름이 들어가는 outputPath를 쓰지 않는다.
      join(testInfo.project.outputDir, `profile-${testInfo.testId}`),
      { baseURL },
    )
    return { context, page: await context.newPage() }
  }

  const first = await openBrowser()
  await mockBooks(first.page)
  await addFavorites(first.page, 2)
  await first.context.close()

  const second = await openBrowser()
  await second.page.goto('/favorites')
  await expectOrders(second.page, [2, 1])
  await expectCount(second.page, 2)
  await second.context.close()
})

test('FAV-04-1 FAV-05-1 11권을 찜하면 나중에 찜한 책부터 1페이지에 10권, 2페이지에 1권이 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 11)
  await expectOrders(page, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])

  await getPageButton(page, '2페이지').click()
  await expectOrders(page, [1])
  await expectCount(page, 11)
  await expectCurrentPage(page, 2)
  await expect(page).toHaveURL('/favorites?page=2')

  await page.reload()
  await expectOrders(page, [1])
})

test('찜한 책이 10권이면 페이지 번호가 보이지 않는다', async ({ page }) => {
  await mockBooks(page)
  await addFavorites(page, 10)
  await expect(getFavorites(page)).toHaveCount(10)
  await expect(getPagination(page)).toBeHidden()
})

/** 사람은 스크롤이 끝난 화면을 보고 누른다. 스크롤한 직후에 바로 누르면 Firefox는 그 뒤의 스크롤을 멈춘다. */
const scrollTo = async (target: Locator) => {
  await target.scrollIntoViewIfNeeded()
  await target.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      }),
  )
}

test('페이지를 옮기면 도서 검색처럼 맨 위로 올라가고, 펼친 책은 접히고, 뒤로 가면 보던 페이지가 보인다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 })
  await mockBooks(page)
  await addFavorites(page, 11)
  await getFavorite(page, 11).getByRole('button', { name: '상세보기' }).click()
  await expect(page.getByText('하루키 11권의 책 소개')).toBeVisible()

  await scrollTo(getPageButton(page, '2페이지'))
  await getPageButton(page, '2페이지').click()
  await expectOrders(page, [1])
  await expectAtTop(page)

  await getPageButton(page, '1페이지').click()
  await expect(page).toHaveURL('/favorites?page=1')
  await expect(getFavorites(page)).toHaveCount(10)
  await expect(page.getByText('하루키 11권의 책 소개')).toBeHidden()

  await page.goBack()
  await expectOrders(page, [1])
})

for (const { address, corrected } of [
  { address: '99', corrected: '2' },
  { address: '0', corrected: '1' },
  { address: '글자', corrected: '1' },
]) {
  test(`찜 목록의 주소가 ${address}페이지이면 ${corrected}페이지가 보이고, 뒤로 가도 잘못된 주소로 돌아가지 않는다`, async ({
    page,
  }) => {
    await mockBooks(page)
    await addFavorites(page, 11)

    await page.goto(`/favorites?page=${address}`)
    await expect(page).toHaveURL(`/favorites?page=${corrected}`)
    await expectCurrentPage(page, Number(corrected))
    await expect(getFavorites(page)).toHaveCount(corrected === '2' ? 1 : 10)

    await page.goBack()
    await expect(page).toHaveURL('/favorites')
    await expect(getFavorites(page)).toHaveCount(10)
  })
}

test('찜한 책이 없을 때 3페이지를 열면 빈 상태가 보이고 주소는 1페이지로 바뀐다', async ({
  page,
}) => {
  await page.goto('/favorites?page=3')
  await expect(getEmptyText(page)).toBeVisible()
  await expect(page).toHaveURL('/favorites?page=1')
})

test('FAV-05-2 찜을 해제했다가 다시 찜한 책이 맨 위에 보인다', async ({ page }) => {
  await mockBooks(page)
  await addFavorites(page, 3)
  await expectOrders(page, [3, 2, 1])

  await goToSearch(page)
  await toggleHeart(page, 1, false)
  await toggleHeart(page, 1, true)
  await openFavorites(page)
  await expectOrders(page, [1, 3, 2])
})

test('FAV-06-1 11권 중 1페이지에서 한 권을 해제하면 다음 책이 빈자리를 채워 10권이 보이고 총 10건이다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 11)
  await removeFavorite(page, 5)
  await expectOrders(page, [11, 10, 9, 8, 7, 6, 4, 3, 2, 1])
  await expectCount(page, 10)

  await page.reload()
  await expectOrders(page, [11, 10, 9, 8, 7, 6, 4, 3, 2, 1])
})

test('FAV-06-2 2페이지에 한 권만 있을 때 해제하면 1페이지가 보이고, 새로고침해도 1페이지다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 11)
  await getPageButton(page, '2페이지').click()
  await expectOrders(page, [1])

  await removeFavorite(page, 1)
  await expectOrders(page, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  await expectCount(page, 10)
  await expect(page).toHaveURL('/favorites?page=1')
  await page.reload()
  await expect(getFavorites(page)).toHaveCount(10)
})

test('마지막 책을 해제하면 빈 상태가 보이고, 저장이 끝난 뒤에도 그대로다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 1)
  await removeFavorite(page, 1)
  await expect(getEmptyText(page)).toBeVisible()
  await expectCount(page, 0)
  await page.reload()
  await expect(getEmptyText(page)).toBeVisible()
})

test('FAV-06-3 해제한 내용을 저장하지 못하면 책이 처음부터 원래 자리로 돌아오고 총 건수도 되돌아온다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'delete', bookKey: '하루키-2' }])
  await mockBooks(page)
  await addFavorites(page, 3)

  // 잠깐 다른 자리에 보였다가 옮겨 가는 것도 찾도록, 바뀔 때마다 순서를 모은다.
  const orders = await getFavoriteList(page).evaluateHandle((list) => {
    const seen: string[] = []
    new MutationObserver(() => {
      const titles = [...list.children].map((item) => /(\d+)권/.exec(item.innerHTML)?.[1])
      const order = titles.join()
      if (seen.at(-1) !== order) seen.push(order)
    }).observe(list, { childList: true, subtree: true })
    return seen
  })
  await removeFavorite(page, 2)
  await expectOrders(page, [3, 1])
  await expectCount(page, 2)

  await expectOrders(page, [3, 2, 1])
  await expectCount(page, 3)
  // 저장된 값을 다시 읽은 뒤에도 같은 순서인지 확인한다.
  await page.waitForTimeout(500)
  expect(await orders.jsonValue()).toEqual(['3,1', '3,2,1'])
})

test('FAV-06-4 책을 펼쳐 둔 채 다른 책의 찜을 해제해도 펼쳐 둔 책은 펼쳐져 있고, 남은 책을 다시 만들지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 11)
  await getFavorite(page, 9).getByRole('button', { name: '상세보기' }).click()
  await expect(page.getByText('하루키 9권의 책 소개')).toBeVisible()
  const kept = await getFavorites(page).evaluateAll((items) => {
    Object.assign(window, { keptItems: items })
    return items.length
  })
  expect(kept).toBe(10)

  await removeFavorite(page, 11)
  await expectOrders(page, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
  await expect(page.getByText('하루키 9권의 책 소개')).toBeVisible()
  const survived = await page.evaluate(
    'window.keptItems.filter((item) => item.isConnected).length',
  )
  expect(survived).toBe(9)
})

test('FAV-07-1 상세보기를 누르면 책이 펼쳐지고, 구매하기를 누르면 새 탭이 열린다', async ({
  page,
}) => {
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await mockBooks(page)
  await addFavorites(page, 1)
  const detailButton = getFavorite(page, 1).getByRole('button', { name: '상세보기' })
  await detailButton.click()
  await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()
  await detailButton.click()
  await expect(page.getByText('하루키 1권의 책 소개')).toBeHidden()

  const opened = page.context().waitForEvent('page')
  await getFavorite(page, 1).getByRole('link', { name: '구매하기' }).click()
  await expect(await opened).toHaveURL('https://book.example/1')
  await expectOrders(page, [1])
})

test('COMMON-10-13 표지, 저자, 출판사, 책 소개, 가격, 구매 링크가 없는 책도 찜할 수 있고, 내가 찜한 책에서도 검색 결과와 같은 문구와 기본 표지가 보인다', async ({
  page,
}) => {
  const missing = {
    thumbnail: null,
    authors: [],
    publisher: null,
    contents: null,
    price: null,
    salePrice: -1,
    url: null,
  }
  // 첫 책만 정보가 없다. 둘째 책은 표지의 자리를 비교하는 데 쓴다.
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return {
      ...rest,
      books: books.map((book, index) => (index === 0 ? { ...book, ...missing } : book)),
    }
  })
  /** 없는 정보의 자리에 정한 문구와 기본 표지가 보이는지 접힌 책과 펼친 책에서 확인한다. */
  const expectMissing = async (book: Locator, full: Locator) => {
    const detailButtons = [book, full].map((item) =>
      item.getByRole('button', { name: '상세보기' }),
    )
    const price = book.getByText('가격 정보 없음', { exact: true })
    const expectCommon = async () => {
      for (const text of ['저자 정보 없음', '출판사 정보 없음']) {
        await expect(book.getByText(text, { exact: true })).toBeVisible()
      }
      await expect(price).toHaveCount(1)
      await expect(price).toBeVisible()
      await expect(book.getByText(/원$/)).toHaveCount(0)
      await expect(book.getByRole('button', { name: '판매처 없음' })).toBeDisabled()
      await expect(book.getByRole('link')).toHaveCount(0)
      await expectDefaultCover(book, full)
    }

    await expectCommon()
    for (const button of detailButtons) await button.click()
    await expect(book.getByText('책 소개가 없습니다.', { exact: true })).toBeVisible()
    for (const item of [book, full]) await waitForMotion(item)
    await expectCommon()
    for (const button of detailButtons) await button.click()
    await expect(book.getByText('책 소개가 없습니다.')).toBeHidden()
  }

  await openSearch(page)
  await expectMissing(getBooks(page).nth(0), getBooks(page).nth(1))
  await toggleHeart(page, 1, true)
  await toggleHeart(page, 2, true)

  await openFavorites(page)
  await expectCount(page, 2)
  await expectOrders(page, [2, 1])
  await expectMissing(getFavorite(page, 1), getFavorite(page, 2))

  // 저장된 값을 다시 읽어도 같다.
  await page.reload()
  await expectOrders(page, [2, 1])
  await expectMissing(getFavorite(page, 1), getFavorite(page, 2))
})

test('COMMON-18-8 정보가 하나도 없는 책은 정한 문구로 보이고 찜 버튼, 판매처 없음, 상세보기를 누를 수 없다', async ({
  page,
}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    const missing = {
      thumbnail: null,
      title: null,
      authors: [],
      publisher: null,
      contents: null,
      price: null,
      salePrice: null,
      url: null,
    }
    return {
      ...rest,
      books: books.map((book, index) => (index === 0 ? { ...book, ...missing } : book)),
    }
  })
  await openSearch(page)
  const [empty, full] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  for (const text of ['제목', '저자', '출판사', '가격']) {
    await expect(empty.getByText(`${text} 정보 없음`, { exact: true })).toBeVisible()
  }
  await expectDefaultCover(empty, full)
  for (const name of ['찜하기', '판매처 없음', '상세보기']) {
    await expect(empty.getByRole('button', { name })).toBeDisabled()
  }
  // 나머지 책은 그대로 쓸 수 있다.
  await toggleHeart(page, 2, true)
  await expect(full.getByRole('button', { name: '상세보기' })).toBeEnabled()
})

test('COMMON-18-9 구분할 수 없는 책 중 첫 번째 책만 찜하고 펼칠 수 있고, 두 번째 책은 누를 수 없다', async ({
  page,
}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    const same = { title: '같은 책', url: null }
    return {
      ...rest,
      books: books.map((book, index) => {
        if (index === 0) return { ...book, ...same }
        return index === 1 ? { ...book, ...same, isDuplicate: true } : book
      }),
    }
  })
  await openSearch(page)
  const [first, second] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  await expect(getHeart(getBooks(page), 2)).toBeDisabled()
  await expect(second.getByRole('button', { name: '상세보기' })).toBeDisabled()
  await expect(second.getByRole('button', { name: '판매처 없음' })).toBeDisabled()

  await toggleHeart(page, 1, true)
  await expectFavorite(getHeart(getBooks(page), 2), false)
  await first.getByRole('button', { name: '상세보기' }).click()
  await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()

  await openFavorites(page)
  await expectCount(page, 1)
})

test('COMMON-11-1 찜을 해제한 책은 검색 결과에서 빈 하트로 보이고 찜 목록에 없다', async ({
  page,
}) => {
  await mockBooks(page)
  await addFavorites(page, 2)
  await goToSearch(page)
  await toggleHeart(page, 1, false)
  await openFavorites(page)
  await expectOrders(page, [2])
  await expectCount(page, 1)
})

test('두 페이지를 오가도 같은 책의 하트가 같은 상태로 보인다', async ({ page }) => {
  const expectSearchHearts = async (expected: boolean[]) => {
    for (const [index, isFavorite] of expected.entries()) {
      await expectFavorite(getHeart(getBooks(page), index + 1), isFavorite)
    }
  }

  await mockBooks(page)
  await addFavorites(page, 3)
  for (const order of [1, 2, 3]) {
    await expectFavorite(getHeart(getFavorites(page), order), true)
  }

  await removeFavorite(page, 2)
  await expectOrders(page, [3, 1])
  await goToSearch(page)
  await expectSearchHearts([true, false, true, false])
  await page.reload()
  await expectSearchHearts([true, false, true, false])
})

for (const width of [390, 320]) {
  test(`화면 폭 ${width}px에서 찜 목록, 2페이지, 빈 상태, 오류가 가로로 넘치지 않는다`, async ({
    page,
  }) => {
    const expectNoHorizontalScroll = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)

    await page.setViewportSize({ width, height: 800 })
    await page.goto('/favorites')
    await expect(getEmptyText(page)).toBeVisible()
    await expectNoHorizontalScroll()

    await mockBooks(page, () => ({
      authors: ['Pneumonoultramicroscopicsilicovolcanoconiosis'],
      publisher: 'Pneumonoultramicroscopicsilicovolcanoconiosis',
    }))
    await addFavorites(page, 11)
    await getFavorite(page, 11).getByRole('button', { name: '상세보기' }).click()
    await expectNoHorizontalScroll()
    await getPageButton(page, '2페이지').click()
    await expectOrders(page, [1])
    await expectNoHorizontalScroll()

    await breakReading(page, Number.MAX_SAFE_INTEGER)
    await page.reload()
    await expectFailed(page)
    await expectNoHorizontalScroll()
  })
}
