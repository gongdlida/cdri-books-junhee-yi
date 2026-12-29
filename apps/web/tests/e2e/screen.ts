import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

export const getSearchInput = (page: Page) =>
  page.getByRole('textbox', { name: '검색어', exact: true })

export const search = async (page: Page, query: string) => {
  await getSearchInput(page).fill(query)
  await getSearchInput(page).press('Enter')
}

export const getBookList = (page: Page) =>
  page.getByRole('list', { name: '도서 검색 결과' })

export const getBooks = (page: Page) => getBookList(page).getByRole('listitem')

export const getBook = (page: Page, title: string) =>
  page.getByRole('heading', { name: title, exact: true })

/** 스켈레톤은 화면 낭독기가 읽지 않는, 글자 없는 줄이다. */
export const getSkeletonRows = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('listitem', { includeHidden: true })
    .filter({ hasNotText: /\S/ })

/** 스켈레톤만 보이고 책은 한 권도 보이지 않는지 확인한다. */
export const expectSkeleton = async (page: Page) => {
  await expect(getSkeletonRows(page)).toHaveCount(10)
  await expect(getSkeletonRows(page).first()).toBeVisible()
  // 화면 낭독기가 읽는 줄이 없어야 한다.
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0)
}

/** 책이 흐려지지 않고 보이고, 스켈레톤은 없는지 확인한다. */
export const expectClearBooks = async (page: Page) => {
  await expect(getBookList(page)).toBeVisible()
  await expect(getBookList(page)).toHaveCSS('opacity', '1')
  await expect(getSkeletonRows(page)).toHaveCount(0)
}

export const getEmptyText = (page: Page) => page.getByText('검색된 결과가 없습니다.')

export const expectInitialScreen = async (page: Page) => {
  await expect(page).toHaveURL('/')
  await expect(getSearchInput(page)).toHaveValue('')
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(getEmptyText(page)).toBeVisible()
}

export const getSearchingText = (page: Page) => page.getByText('검색 중…')

/** 책 그림은 꾸미는 그림이라 이름이 없고 역할이 presentation이다. */
export const getEmptyPicture = (page: Page) => page.getByRole('presentation')

export const getPagination = (page: Page) =>
  page.getByRole('navigation', { name: '페이지' })

export const getPageButton = (page: Page, name: string) =>
  getPagination(page).getByRole('button', { name, exact: true })

export const expectCurrentPage = (page: Page, number: number) =>
  expect(getPageButton(page, `${number}페이지`)).toHaveAttribute('aria-current', 'page')

export const getFailedText = (page: Page) =>
  page.getByText('검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요')

/** 오류 화면의 버튼이다. 토스트에도 이름이 같은 버튼이 있어 본문에서만 찾는다. */
export const getRetryButton = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: '다시 시도' })

export const getToast = (page: Page) =>
  page.getByRole('region', { name: '알림' }).getByRole('dialog')

export const getBackButton = (page: Page) =>
  page.getByRole('button', { name: '뒤로 가기' })

/** 화면 낭독기에만 알리는 글자는 폭이 1px이라 toBeVisible로 구분되지 않는다. */
export const expectSearchingOnScreen = (page: Page, expected: boolean) =>
  expect
    .poll(async () => ((await getSearchingText(page).boundingBox())?.width ?? 0) > 1)
    .toBe(expected)

export const expectAtTop = (page: Page) =>
  expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

/** 글자가 화면에서 사라진 횟수를 센다. 화면이 바뀔 때마다 확인해 잠깐 사라진 것도 찾는다. */
export const watchText = async (page: Page, text: string) => {
  const missed = await page.evaluateHandle((expected) => {
    const count = { value: 0 }
    new MutationObserver(() => {
      if (!document.body.innerText.includes(expected)) count.value += 1
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
    return count
  }, text)
  return async () => (await missed.jsonValue()).value
}

export const getDetailButton = (page: Page) =>
  page.getByRole('button', { name: '상세검색' })

export const getDetailPopup = (page: Page) =>
  page.getByRole('dialog', { name: '상세 검색' })

export const getDetailInput = (page: Page) =>
  page.getByRole('textbox', { name: '상세 검색어' })

export const getTargetSelect = (page: Page) =>
  page.getByRole('combobox', { name: '검색 조건' })

export const getDetailSubmit = (page: Page) =>
  page.getByRole('button', { name: '검색하기' })

export const chooseTarget = async (page: Page, name: string) => {
  await getTargetSelect(page).click()
  await page.getByRole('option', { name }).click()
}

/** 팝업을 열어 처음 값인 제목으로 검색한다. */
export const searchDetail = async (page: Page, query: string) => {
  await getDetailButton(page).click()
  await getDetailInput(page).fill(query)
  await getDetailSubmit(page).click()
}

/** 팝업을 열어 들어 있는 조건과 검색어를 확인한다. */
export const expectDetail = async (page: Page, target: string, query: string) => {
  await getDetailButton(page).click()
  await expect(getTargetSelect(page)).toHaveText(target)
  await expect(getDetailInput(page)).toHaveValue(query)
}

export const getHistory = (page: Page) => page.getByRole('list', { name: '검색 기록' })

export const getHistoryButton = (page: Page, name: string) =>
  getHistory(page).getByRole('button', { name, exact: true })

/** 검색창을 눌러 연 기록이 위에서부터 이 순서인지 확인한다. */
export const expectHistory = async (page: Page, keywords: string[]) => {
  await getSearchInput(page).click()
  await expect(getHistory(page).getByRole('listitem')).toHaveText(keywords)
}

/** 하트가 찜한 상태인지 확인한다. */
export const expectFavorite = (heart: Locator, expected: boolean) =>
  expect(heart).toHaveAttribute('aria-pressed', String(expected))

/** 펼치거나 접는 움직임이 끝날 때까지 기다린다. */
export const waitForMotion = (book: Locator) =>
  book.evaluate((item) =>
    Promise.all(item.getAnimations().map(({ finished }) => finished)),
  )
