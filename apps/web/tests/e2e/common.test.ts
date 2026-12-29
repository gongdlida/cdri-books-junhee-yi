import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import {
  createBooks,
  createBrokenReply,
  createErrorReply,
  createGate,
  mockBookList,
} from '@/tests/e2e/book-list-api'
import { BLUE } from '@/tests/e2e/color'
import {
  expectCurrentPage,
  expectDetail,
  expectFavorite,
  expectHistory,
  expectInitialScreen,
  getBackButton,
  getBook,
  getBookList,
  getBooks,
  getDetailButton,
  getEmptyText,
  getFailedText,
  getPageButton,
  getRetryButton,
  getSearchingText,
  getSearchInput,
  search,
} from '@/tests/e2e/screen'

const getMenu = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '메뉴' }).getByRole('link', { name })

const getFavoritesTitle = (page: Page) =>
  page.getByRole('heading', { name: '내가 찜한 책' })

const getLogo = (page: Page) => page.getByRole('link', { name: 'CERTICOS BOOKS' })

const getResetDialog = (page: Page) =>
  page.getByRole('dialog', { name: '검색을 초기화할까요?' })

const getDialogButton = (page: Page, name: '유지' | '초기화') =>
  getResetDialog(page).getByRole('button', { name })

/** 로고를 누르고, 묻는 다이얼로그에서 초기화를 누른다. */
const resetFromLogo = async (page: Page) => {
  await getLogo(page).click()
  await getDialogButton(page, '초기화').click()
  await expect(getResetDialog(page)).toBeHidden()
}

const getUnexpectedErrorText = (page: Page) => page.getByText('화면을 불러오지 못했어요')

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

test('COMMON-01-1 현재 페이지의 메뉴에만 밑줄이 보인다', async ({ page }) => {
  const expectUnderlined = async (current: string, other: string) => {
    await expect(getMenu(page, current)).toHaveCSS('border-bottom-color', BLUE)
    await expect(getMenu(page, other)).not.toHaveCSS('border-bottom-color', BLUE)
  }

  await page.goto('/')
  await expectUnderlined('도서 검색', '내가 찜한 책')
  await getMenu(page, '내가 찜한 책').click()
  await expect(page).toHaveURL('/favorites')
  await expectUnderlined('내가 찜한 책', '도서 검색')
})

test('COMMON-01-3 검색 결과의 2페이지에서 도서 검색을 누르면 화면이 그대로이고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  expect(requests).toEqual([{ query: '하루키', page: 2 }])
})

test('COMMON-01-3 검색 전 화면에서 도서 검색을 눌러도 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test('COMMON-01-4 2페이지에서 내가 찜한 책에 갔다가 도서 검색을 누르면 2페이지가 보이고, 뒤로 가면 거쳐 온 순서대로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await page.goBack()
  await expectInitialScreen(page)
})

test('COMMON-01-5 검색한 적이 없으면 내가 찜한 책에서 도서 검색을 눌렀을 때 검색 전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/')
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('COMMON-01-6 내가 찜한 책에서 새로고침하고 도서 검색을 누르면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await page.reload()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('COMMON-01-8 상세 검색 결과에서 내가 찜한 책에 갔다가 도서 검색을 누르면 같은 상세 검색 결과가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키&target=person&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expectCurrentPage(page, 2)
  await expect(getSearchInput(page)).toHaveValue('')
  await expectDetail(page, '저자명', '하루키')
  for (const request of requests) {
    expect(request).toEqual({ query: '하루키', target: 'person', page: 2 })
  }
})

test('COMMON-01-9 검색을 초기화한 뒤 내가 찜한 책에서 도서 검색을 누르면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await resetFromLogo(page)
  await expectInitialScreen(page)

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
})

test('새 탭으로 열면 도서 검색 메뉴는 같은 검색을, 로고는 묻지 않고 검색 전 화면을 보여준다', async ({
  page,
}) => {
  // 새 탭의 요청에도 정해 둔 응답을 쓴다.
  await page
    .context()
    .route('**/api/book/search/book-list?*', (route) =>
      route.fulfill({ json: createBooks({ query: '하루키', page: 2, totalCount: 21 }) }),
    )
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  const address = page.url()
  const openInNewTab = async (link: Locator) => {
    const opened = page.context().waitForEvent('page')
    await link.click({ modifiers: ['ControlOrMeta'] })
    return opened
  }
  const expectNewTabs = async () => {
    const searchTab = await openInNewTab(getMenu(page, '도서 검색'))
    await expect(searchTab).toHaveURL(address)
    await expect(getBook(searchTab, '하루키 11권')).toBeVisible()
    await expectInitialScreen(await openInNewTab(getLogo(page)))
    await expect(getResetDialog(page)).toBeHidden()
  }

  await expectNewTabs()
  await expect(getBook(page, '하루키 11권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await expectNewTabs()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test.describe('자바스크립트를 실행하기 전', () => {
  test.use({ javaScriptEnabled: false })

  test('처음 받은 HTML에 헤더의 로고와 메뉴가 모두 있다', async ({ page }) => {
    for (const address of ['/', '/favorites', '/no-such-page']) {
      await page.goto(address)
      await expect(getLogo(page)).toBeVisible()
      await expect(getMenu(page, '도서 검색')).toBeVisible()
      await expect(getMenu(page, '내가 찜한 책')).toBeVisible()
    }
  })
})

test('COMMON-02-4 검색한 적이 없으면 내가 찜한 책에서 로고를 눌렀을 때 검색 전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getLogo(page).click()
  await expectInitialScreen(page)
})

test('COMMON-02-6 검색 결과에서 로고를 누르고 초기화하면 검색 전 화면이 보이고, 뒤로 가면 보던 검색 결과가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await resetFromLogo(page)
  await expectInitialScreen(page)

  await page.goBack()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)
})

test('COMMON-02-6 상세 검색 결과에서 검색창에 글자를 넣어 두고 초기화해도 검색 전 화면의 검색창은 비어 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&target=person')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getSearchInput(page).fill('고양이')

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await expectDetail(page, '제목', '')
})

test('검색 결과를 오래 보다가 인터넷이 끊긴 채로 초기화해도 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  // Next.js가 미리 받아 둔 화면을 버릴 만큼 시간을 보낸다.
  await page.clock.install()
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await page.clock.fastForward('10:00')
  await page.context().setOffline(true)

  await resetFromLogo(page)
  await expectInitialScreen(page)
})

test('COMMON-02-7 검색한 뒤 내가 찜한 책에서 로고를 누르고 초기화하면 검색 전 화면이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

/** 검색 결과의 2페이지에서 로고를 누르고 다이얼로그를 닫으면, 화면과 방문 기록이 그대로이고 다시 검색하지 않는지 확인한다. */
const expectSearchResultKept = async (
  page: Page,
  closeDialog: (page: Page) => Promise<void>,
) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  await getLogo(page).click()
  await expect(getResetDialog(page)).toBeVisible()
  await closeDialog(page)
  await expect(getResetDialog(page)).toBeHidden()
  await expect(getLogo(page)).toBeFocused()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requests).toEqual([{ query: '하루키', page: 2 }])

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
}

test('COMMON-02-11 2페이지에서 내가 찜한 책에 갔다가 로고를 누르고 유지를 누르면 2페이지가 보이고, 뒤로 가면 내가 찜한 책이 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  const address = page.url()
  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()

  await getLogo(page).click()
  await getDialogButton(page, '유지').click()
  await expect(getResetDialog(page)).toBeHidden()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expectCurrentPage(page, 2)

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

test('COMMON-02-12 검색 결과에서 로고를 누르고 유지를 누르면 보던 화면이 그대로 보이고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await expectSearchResultKept(page, () => getDialogButton(page, '유지').click())
})

for (const { name, close } of [
  { name: 'Esc', close: (page: Page) => page.keyboard.press('Escape') },
  { name: '다이얼로그의 바깥', close: (page: Page) => page.mouse.click(5, 5) },
]) {
  test(`COMMON-02-13 검색 결과에서 ${name}을(를) 눌러 닫으면 보던 화면이 그대로 보이고 키보드 위치가 로고로 돌아간다`, async ({
    page,
  }) => {
    await expectSearchResultKept(page, close)
  })

  test(`COMMON-02-13 내가 찜한 책에서 ${name}을(를) 눌러 닫으면 보던 화면이 그대로 보이고 키보드 위치가 로고로 돌아간다`, async ({
    page,
  }) => {
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키&page=2')
    await expect(getBook(page, '하루키 11권')).toBeVisible()
    await getMenu(page, '내가 찜한 책').click()
    await expect(getFavoritesTitle(page)).toBeVisible()

    await getLogo(page).click()
    await expect(getResetDialog(page)).toBeVisible()
    await close(page)
    await expect(getResetDialog(page)).toBeHidden()
    await expect(getLogo(page)).toBeFocused()
    await expect(page).toHaveURL('/favorites')
    await expect(getFavoritesTitle(page)).toBeVisible()

    await page.goBack()
    await expect(getBook(page, '하루키 11권')).toBeVisible()
  })
}

test('COMMON-02-9 검색 전 화면에서 로고를 누르면 다이얼로그가 보이지 않고, 뒤로 한 번이면 이전 화면이 보인다', async ({
  page,
}) => {
  await page.goto('/favorites')
  await getMenu(page, '도서 검색').click()
  await expectInitialScreen(page)
  await getLogo(page).click()
  await expectInitialScreen(page)
  await expect(getResetDialog(page)).toBeHidden()

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
})

for (const { name, address } of [
  { name: '검색어가 아닌 값만', address: '/?utm_source=share' },
  { name: '공백뿐인 검색어가', address: '/?query=%20' },
]) {
  test(`COMMON-02-9 주소에 ${name} 있어도 검색 전 화면이면 다이얼로그가 보이지 않는다`, async ({
    page,
  }) => {
    await page.goto(address)
    await expect(getEmptyText(page)).toBeVisible()
    await getLogo(page).click()
    await expect(getResetDialog(page)).toBeHidden()
    await expect(getEmptyText(page)).toBeVisible()
  })
}

test('COMMON-02-10 초기화해도 검색 기록이 남아 있다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await resetFromLogo(page)
  await expectInitialScreen(page)
  await expectHistory(page, ['하루키'])
})

test('페이지 번호가 없는 주소로 접속해도 도서 검색 메뉴는 보던 화면을 그대로 보여준다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/favorites')
  await page.goto('/?query=하루키')
  const address = page.url()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  expect(requests).toEqual([{ query: '하루키', page: 1 }])

  await page.goBack()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await page.goForward()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await getMenu(page, '내가 찜한 책').click()
  await expect(getFavoritesTitle(page)).toBeVisible()
  await getMenu(page, '도서 검색').click()
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
})

test('COMMON-15-1 두 페이지의 탭 제목이 서로 다르고 페이지 이름으로 시작한다', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('도서 검색 | CERTICOS BOOKS')
  await getMenu(page, '내가 찜한 책').click()
  await expect(page).toHaveTitle('내가 찜한 책 | CERTICOS BOOKS')
})

// 탭 아이콘은 화면에 없어 역할이나 글자로 찾을 수 없다. 처음 받은 HTML에서 읽는다.
test('COMMON-15-2 두 페이지의 탭에 아이콘이 있고, 아이콘을 불러올 때 오류가 나지 않는다', async ({
  request,
}) => {
  for (const address of ['/', '/favorites']) {
    const html = await (await request.get(address)).text()
    const iconAddress = /<link rel="icon" href="([^"]+)"/.exec(html)?.[1]
    if (!iconAddress) throw new Error('탭 아이콘이 없습니다.')

    const icon = await request.get(iconAddress)
    expect(icon.ok()).toBe(true)
    expect(icon.headers()['content-type']).toMatch(/^image\//)
  }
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
  await mockBookList(page, () => createBrokenReply())
  await page.goto('/?query=하루키')
  await expect(getUnexpectedErrorText(page)).toBeVisible()
  await expect(getRetryButton(page)).toBeVisible()
})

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

/** Tab만 눌러 요소를 선택한다. */
const tabTo = async (page: Page, target: Locator) => {
  for (let count = 0; count < 100; count += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Tab으로 선택할 수 없습니다.')
}

test('APP-07-1 마우스 없이 검색, 상세보기, 찜하기, 구매하기, 페이지 이동을 할 수 있다', async ({
  page,
}) => {
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')

  await tabTo(page, getSearchInput(page))
  await page.keyboard.type('하루키')
  await page.keyboard.press('Enter')
  await expect(getBooks(page)).toHaveCount(10)

  const book = getBooks(page).first()
  const heart = book.getByRole('button', { name: '찜하기' })
  await tabTo(page, heart)
  await page.keyboard.press('Enter')
  await expectFavorite(heart, true)

  const opened = page.context().waitForEvent('page')
  await tabTo(page, book.getByRole('link', { name: '구매하기' }))
  await page.keyboard.press('Enter')
  await expect(await opened).toHaveURL('https://book.example/1')
  await (await opened).close()

  await tabTo(page, book.getByRole('button', { name: '상세보기' }))
  await page.keyboard.press('Enter')
  await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()

  await tabTo(page, getPageButton(page, '2페이지'))
  await page.keyboard.press('Enter')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
})

test('APP-07-1 마우스 없이 로고로 검색을 초기화하거나 유지할 수 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await tabTo(page, getLogo(page))
  await page.keyboard.press('Enter')
  await expect(getDialogButton(page, '유지')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getResetDialog(page)).toBeHidden()
  await expect(getLogo(page)).toBeFocused()
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(getDialogButton(page, '유지')).toBeFocused()
  await tabTo(page, getDialogButton(page, '초기화'))
  await page.keyboard.press('Enter')
  await expectInitialScreen(page)
})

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

  test(`APP-05-4 화면 폭 ${width}px에서 상세검색의 오른쪽 끝이 목록의 오른쪽 끝과 같다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1080 })
    await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
    await page.goto('/?query=하루키')
    await expect(getBooks(page)).toHaveCount(10)

    const button = await readBox(getDetailButton(page))
    const list = await readBox(getBookList(page))
    expect(button.x + button.width).toBeCloseTo(list.x + list.width, 0)
  })
}

test('APP-06-1 767px이면 모바일 배치로, 768px이면 데스크톱 배치로 보인다', async ({
  page,
}) => {
  const isMenuBelowLogo = async () => {
    const logo = await readBox(getLogo(page))
    const menu = await readBox(getMenu(page, '도서 검색'))
    return menu.y >= logo.y + logo.height
  }

  await page.setViewportSize({ width: 767, height: 800 })
  await page.goto('/')
  expect(await isMenuBelowLogo()).toBe(true)
  await page.setViewportSize({ width: 768, height: 800 })
  expect(await isMenuBelowLogo()).toBe(false)

  const logo = await readBox(getLogo(page))
  const menu = await readBox(getMenu(page, '도서 검색'))
  expect(menu.x).toBeGreaterThan(logo.x + logo.width)
})
