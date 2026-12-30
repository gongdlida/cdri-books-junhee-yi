import { join } from 'node:path'

import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  createErrorReply,
  expectHistory,
  getBook,
  getBookList,
  getBooks,
  getDetailButton,
  getEmptyText,
  getHistory,
  getResetButton,
  getSearchInput,
  mockBookList,
  search,
  searchDetail,
} from '@/tests/e2e/book/helper'
import {
  BLUE,
  expectAtTop,
  getBackButton,
  paintOnWhite,
  pressTab,
  readBox,
  tabTo,
} from '@/tests/e2e/helper'

const getHistoryButton = (page: Page, name: string) =>
  getHistory(page).getByRole('button', { name, exact: true })

const HISTORY_HOVER = 'rgb(210 214 218 / 50%)'

const LONG_KEYWORD = '아주 긴 검색어 '.repeat(20).trim()

/** 기록이 가득 찰 때까지 검색할 검색어 8개다. */
const FULL_QUERIES = Array.from({ length: 8 }, (_, index) => `검색어${index + 1}`)
const FULL_HISTORY = [...FULL_QUERIES].reverse()

const mockBooks = (page: Page) =>
  mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))

/** 책이 보일 때까지 기다리며 순서대로 검색한다. */
const searchAll = async (page: Page, queries: string[]) => {
  for (const query of queries) {
    await search(page, query)
    await expect(getBook(page, `${query} 1권`)).toBeVisible()
  }
}

test('SEARCH-05-1 서로 다른 검색어로 9번 검색하면 기록은 8개이고 첫 검색어는 없다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  const queries = Array.from({ length: 9 }, (_, index) => `검색어${index + 1}`)
  await searchAll(page, queries)

  await expectHistory(page, queries.slice(1).reverse())
})

for (const { name, breakStorage } of [
  {
    name: '저장소를 열지 못해도',
    breakStorage: () => {
      IDBFactory.prototype.open = () => {
        throw new Error('저장소를 열 수 없습니다.')
      }
    },
  },
  {
    name: '저장소가 답하지 않아도',
    breakStorage: () => {
      const open = IDBFactory.prototype.open
      IDBFactory.prototype.open = function (...args) {
        const request = open.apply(this, args)
        // 열렸다는 알림을 막아 끝나지 않는 요청으로 만든다.
        request.addEventListener('success', (event) => event.stopImmediatePropagation())
        return request
      }
    },
  },
  {
    name: '저장 공간이 부족해도',
    breakStorage: () => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('', 'QuotaExceededError')
      }
    },
  },
]) {
  test(`SEARCH-05-3 ${name} 검색 결과가 보이고 기록 목록은 열리지 않는다`, async ({
    page,
  }) => {
    const errors: Error[] = []
    page.on('pageerror', (error) => errors.push(error))
    await page.addInitScript(breakStorage)
    await mockBooks(page)
    await page.goto('/')
    await searchAll(page, ['하루키', '김영하'])

    await getSearchInput(page).click()
    await expect(getHistory(page)).toBeHidden()
    await expect(getBooks(page)).toHaveCount(10)
    expect(errors).toEqual([])
  })
}

test('SEARCH-05-2 상세 검색을 해도 기록이 늘어나지 않는다', async ({ page }) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키'])
  await searchDetail(page, '김영하')
  await expect(getBook(page, '김영하 1권')).toBeVisible()

  await expectHistory(page, ['하루키'])
})

test('SEARCH-05-4 검색한 주소로 접속하거나 뒤로 가기로 돌아온 검색어는 기록에 생기지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/?query=받은 주소')
  await expect(getBook(page, '받은 주소 1권')).toBeVisible()
  await searchAll(page, ['하루키'])

  await page.goBack()
  await expect(getBook(page, '받은 주소 1권')).toBeVisible()
  await expectHistory(page, ['하루키'])
})

test('SEARCH-05-5 결과가 없거나 실패한 검색어도 기록에 남는다', async ({ page }) => {
  const requests = await mockBookList(page, (request) =>
    request.query === '실패'
      ? createErrorReply(503, 'QUOTA_EXCEEDED')
      : createBooks({ ...request, totalCount: 0 }),
  )
  await page.goto('/')
  await search(page, '없는 책')
  await expect(page).toHaveURL(/query=/)
  // 검색 전 화면에도 같은 문구가 있다. 요청한 뒤에는 그 화면이 사라져 결과의 문구만 남는다.
  await expect.poll(() => requests.length).toBe(1)
  await expect(getEmptyText(page)).toBeVisible()
  await search(page, '실패')
  await expect(getBackButton(page)).toBeVisible()

  await expectHistory(page, ['실패', '없는 책'])
})

test('SEARCH-06-1 같은 검색어로 다시 검색하면 기록에 하나만 있고 맨 위에 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하', '하루키'])

  await expectHistory(page, ['하루키', '김영하'])
})

test('SEARCH-06-2 대소문자가 다르면 다른 기록이고, 앞뒤 공백만 다르면 같은 기록이다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['React', 'react'])
  await search(page, '  React  ')
  await expect(getBook(page, 'React 1권')).toBeVisible()

  await expectHistory(page, ['React', 'react'])
})

test('SEARCH-07-1 검색창을 누르면 최근 검색어부터 보이고, 기록이 없으면 목록이 열리지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await getSearchInput(page).click()
  await expect(getHistory(page)).toBeHidden()

  await searchAll(page, ['하루키', '김영하', '한강'])
  await expect(getHistory(page)).toBeHidden()
  await expectHistory(page, ['한강', '김영하', '하루키'])
})

test('SEARCH-07-1 저장소가 늦게 열려도 나중에 검색한 검색어가 위에 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  // 저장소를 붙잡아 두었다가 두 번 검색한 뒤에 연다.
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    const opened = new Promise<void>((resolve) => {
      Object.assign(window, { openStorage: () => resolve() })
    })
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args)
      request.addEventListener('success', (event) => {
        if (!event.isTrusted) return
        event.stopImmediatePropagation()
        void opened.then(() => request.dispatchEvent(new Event('success')))
      })
      return request
    }
  })
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])
  await page.evaluate('window.openStorage()')

  // 시각이 같으면 글자 순서의 반대인 하루키가 위에 온다.
  await expectHistory(page, ['김영하', '하루키'])
})

test('SEARCH-07-2 검색어를 입력하는 동안에도 기록이 모두 그대로 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])
  await expectHistory(page, ['김영하', '하루키'])

  await getSearchInput(page).fill('')
  await getSearchInput(page).pressSequentially('하루')
  await expect(getHistory(page).getByRole('listitem')).toHaveText(['김영하', '하루키'])
})

test('SEARCH-07-3 기록 목록은 검색하거나, 바깥을 누르거나, Esc를 누르면 닫힌다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])

  await expectHistory(page, ['김영하', '하루키'])
  await getSearchInput(page).press('Enter')
  await expect(getHistory(page)).toBeHidden()

  await expectHistory(page, ['김영하', '하루키'])
  await page.getByRole('heading', { name: '도서 검색', exact: true }).click()
  await expect(getHistory(page)).toBeHidden()

  await expectHistory(page, ['김영하', '하루키'])
  await page.keyboard.press('Escape')
  await expect(getHistory(page)).toBeHidden()

  // 기록을 지운 뒤에는 포커스가 검색창과 목록 어디에도 없다.
  await expectHistory(page, ['김영하', '하루키'])
  await getHistoryButton(page, '김영하 삭제').click()
  await expect(getHistory(page).getByRole('listitem')).toHaveText(['하루키'])
  await page.keyboard.press('Escape')
  await expect(getHistory(page)).toBeHidden()
})

for (const width of [1440, 320]) {
  test(`SEARCH-07-4 폭이 ${width}px일 때 긴 검색어는 한 줄 말줄임으로 보이고 삭제 버튼은 밀려나지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await mockBooks(page)
    await page.goto('/')
    await searchAll(page, ['하루키', LONG_KEYWORD])
    await expectHistory(page, [LONG_KEYWORD, '하루키'])

    const text = getHistory(page).getByText(LONG_KEYWORD)
    await expect(text).toHaveCSS('text-overflow', 'ellipsis')
    expect(await text.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true)
    expect((await readBox(text)).height).toBe(16)

    const longRemove = await readBox(getHistoryButton(page, `${LONG_KEYWORD} 삭제`))
    const shortRemove = await readBox(getHistoryButton(page, '하루키 삭제'))
    const searchBar = await readBox(page.getByRole('search'))
    expect(longRemove).toMatchObject({ x: shortRemove.x, width: 24, height: 24 })
    expect(longRemove.x + longRemove.width).toBeLessThan(searchBar.x + searchBar.width)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

test('SEARCH-07-5 검색 결과가 있을 때 기록 목록을 열어도 건수와 책의 자리가 움직이지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])

  const readPositions = async () => [
    await readBox(page.getByText('총 21건')),
    await readBox(getBookList(page)),
  ]
  const closed = await readPositions()
  await expectHistory(page, ['김영하', '하루키'])
  expect(await readPositions()).toEqual(closed)

  // 목록이 건수를 덮는다.
  const count = await readBox(page.getByText('총 21건'))
  const history = await readBox(getHistory(page))
  expect(history.y).toBeLessThan(count.y)
  expect(history.y + history.height).toBeGreaterThan(count.y + count.height)
})

test('SEARCH-07-6 Tab으로 기록 목록을 지나 책의 구매하기로 옮기면 목록이 닫힌다. 기록을 지운 뒤에도 같다', async ({
  page,
  browserName,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])
  const book = getBooks(page).first()
  const heart = book.getByRole('button', { name: '찜하기' })
  const buyLink = book.getByRole('link', { name: '구매하기' })

  await expectHistory(page, ['김영하', '하루키'])
  await getHistoryButton(page, '하루키 삭제').focus()
  await expect(getHistory(page)).toBeVisible()
  await pressTab(page)
  await expect(getDetailButton(page)).toBeFocused()
  await expect(getHistory(page)).toBeHidden()
  await pressTab(page)
  await expect(heart).toBeFocused()
  await expect(getHistory(page)).toBeHidden()
  await pressTab(page)
  await expect(buyLink).toBeFocused()
  await expect(getHistory(page)).toBeHidden()

  // 지운 뒤에는 포커스가 목록 안에 없는 채로 바깥으로 옮겨 간다.
  await expectHistory(page, ['김영하', '하루키'])
  await getHistoryButton(page, '하루키 삭제').press('Enter')
  await expect(getHistory(page).getByRole('listitem')).toHaveText(['김영하'])
  // Safari는 지운 뒤에 남은 기록부터 다시 선택한다.
  if (browserName === 'webkit') await tabTo(page, getHistoryButton(page, '김영하 삭제'))
  await pressTab(page)
  await expect(getDetailButton(page)).toBeFocused()
  await expect(getHistory(page)).toBeHidden()
  await pressTab(page)
  await expect(heart).toBeFocused()
  await expect(getHistory(page)).toBeHidden()
  await pressTab(page)
  await expect(buyLink).toBeFocused()
  await expect(getHistory(page)).toBeHidden()
})

for (const width of [1440, 320]) {
  test(`SEARCH-07-8 폭이 ${width}px일 때 기록이 8개이면 목록은 5개 반까지만 보이고, 목록 안에서 스크롤하면 8개를 모두 볼 수 있다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await mockBooks(page)
    await page.goto('/')
    await searchAll(page, FULL_QUERIES)
    await expectHistory(page, FULL_HISTORY)

    const rows = getHistory(page).getByRole('listitem')
    const list = await readBox(getHistory(page))
    const sixth = await readBox(rows.nth(5))
    expect(list.y + list.height).toBe(sixth.y + sixth.height / 2)
    // 브라우저에 따라 1px보다 작은 차이가 난다.
    await expect(rows.nth(4)).toBeInViewport({ ratio: 0.99 })
    await expect(rows.nth(6)).not.toBeInViewport()

    await rows.first().hover()
    await page.mouse.wheel(0, 400)
    await expect(rows.last()).toBeInViewport({ ratio: 0.99 })
    expect(await readBox(getHistory(page))).toEqual(list)
    await expectAtTop(page)
  })
}

test('SEARCH-07-9 Tab으로 마지막 기록까지 옮기면 옮길 때마다 그 기록과 선택한 테두리가 잘리지 않고 보인다', async ({
  page,
  browserName,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, FULL_QUERIES)
  await expectHistory(page, FULL_HISTORY)
  const list = await readBox(getHistory(page))

  await page.keyboard.press('Tab')
  await expect(getResetButton(page)).toBeFocused()
  // Firefox는 스크롤되는 목록도 Tab으로 선택한다.
  if (browserName === 'firefox') await page.keyboard.press('Tab')
  for (const query of FULL_HISTORY) {
    for (const name of [query, `${query} 삭제`]) {
      await page.keyboard.press('Tab')
      const button = getHistoryButton(page, name)
      await expect(button).toBeFocused()
      await expect(button).toBeInViewport({ ratio: 1 })
      // 테두리는 버튼에서 2px 떨어져 있고 두께가 2px이다.
      const box = await readBox(button)
      expect(box.x - 4).toBeGreaterThanOrEqual(list.x)
      expect(box.y - 4).toBeGreaterThanOrEqual(list.y)
      expect(box.x + box.width + 4).toBeLessThanOrEqual(list.x + list.width)
      expect(box.y + box.height + 4).toBeLessThanOrEqual(list.y + list.height)
    }
  }
})

test('SEARCH-07-11 검색어나 삭제 버튼에 마우스를 올리면 그 기록의 줄 전체만 배경색이 바뀐다', async ({
  page,
  browserName,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, FULL_QUERIES)
  await expectHistory(page, FULL_HISTORY)
  const rows = getHistory(page).getByRole('listitem')
  const searchBar = await readBox(page.getByRole('search'))

  const readColors = async () => {
    const colors = await rows.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).backgroundColor),
    )
    return Promise.all(colors.map((color) => paintOnWhite(page, color)))
  }
  const plain = await paintOnWhite(page, 'transparent')
  const highlighted = await paintOnWhite(page, HISTORY_HOVER)
  const expectOnlyHovered = (hovered: number | null) =>
    expect
      .poll(readColors)
      .toEqual(FULL_HISTORY.map((_, index) => (index === hovered ? highlighted : plain)))

  await expectOnlyHovered(null)
  for (const name of ['검색어7', '검색어7 삭제']) {
    await getHistoryButton(page, name).hover()
    await expectOnlyHovered(1)
    await expect(getHistoryButton(page, name)).toHaveCSS('opacity', '1')
  }
  expect(await readBox(rows.nth(1))).toMatchObject({
    x: searchBar.x,
    width: searchBar.width,
  })

  // 목록의 둥근 모서리 밖에는 줄이 없다. Safari는 모서리 밖도 줄로 본다.
  if (browserName === 'webkit') return
  const list = await readBox(getHistory(page))
  await page.mouse.move(list.x + 2, list.y + list.height - 2)
  await expectOnlyHovered(null)
})

test('기록의 줄 안에는 눌러도 반응하지 않는 틈이 없다', async ({ page }) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하', '한강'])
  await expectHistory(page, ['한강', '김영하', '하루키'])

  const rows = getHistory(page).getByRole('listitem')
  const row = await readBox(rows.nth(1))
  const right = row.x + row.width - 1
  const bottom = row.y + row.height - 1
  // 검색어와 X의 경계. X는 그림의 왼쪽으로 8px까지다.
  const border = (await readBox(getHistoryButton(page, '김영하 삭제'))).x - 8

  // 지우면 아래의 기록이 같은 자리로 올라온다.
  await page.mouse.click(right, row.y + 1)
  await expect(rows).toHaveText(['한강', '하루키'])
  await page.mouse.click(border + 1, bottom)
  await expect(rows).toHaveText(['한강'])

  await searchAll(page, ['김영하', '하루키'])
  for (const [x, y] of [
    [row.x + 1, row.y + 1],
    [border - 1, bottom],
  ] as const) {
    await getSearchInput(page).click()
    const keyword = await rows.nth(1).innerText()
    await page.mouse.click(x, y)
    await expect(getHistory(page)).toBeHidden()
    await expect(getSearchInput(page)).toHaveValue(keyword)
    await expect(getBook(page, `${keyword} 1권`)).toBeVisible()
  }
})

test('검색창을 선택해도 테두리가 보이지 않고, Tab으로 옮긴 기록과 X에는 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  // 테두리는 글자 칸이 아니라 그것을 감싼 요소에도 붙을 수 있다.
  const expectNoOutline = async () => {
    await expect(getSearchInput(page)).toBeFocused()
    const outlines = await getSearchInput(page).evaluate((input) => {
      const styles: string[] = []
      for (let node: Element | null = input; node; node = node.parentElement) {
        styles.push(getComputedStyle(node).outlineStyle)
      }
      return styles
    })
    expect(new Set(outlines)).toEqual(new Set(['none']))
  }

  await getSearchInput(page).click()
  await expect(getHistory(page)).toBeHidden()
  await expectNoOutline()

  await searchAll(page, ['하루키'])
  await expectHistory(page, ['하루키'])
  await expectNoOutline()

  for (const button of [
    getResetButton(page),
    getHistoryButton(page, '하루키'),
    getHistoryButton(page, '하루키 삭제'),
  ]) {
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    await expect(button).toHaveCSS('outline-width', '2px')
    await expect(button).toHaveCSS('outline-style', 'solid')
    await expect(button).toHaveCSS('outline-color', BLUE)
  }
})

test('SEARCH-08-1 기록의 검색어를 누르면 그 검색어의 결과가 보인다', async ({ page }) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])

  await expectHistory(page, ['김영하', '하루키'])
  await getHistoryButton(page, '하루키').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expect(getHistory(page)).toBeHidden()
  await expectHistory(page, ['하루키', '김영하'])
})

test('다른 글자를 입력하다가 지금 검색어와 같은 기록을 누르면 검색창에 그 검색어가 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키'])

  await expectHistory(page, ['하루키'])
  await getSearchInput(page).fill('김영')
  await getHistoryButton(page, '하루키').click()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('SEARCH-08-2 SEARCH-19-6 Tab으로 초기화 버튼을 지나 기록의 검색어로 옮겨 Enter를 누르면 그 검색어의 결과가 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하'])

  await expectHistory(page, ['김영하', '하루키'])
  await page.keyboard.press('Tab')
  await expect(getResetButton(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(getHistoryButton(page, '김영하')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(getHistoryButton(page, '김영하 삭제')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(getHistoryButton(page, '하루키')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('SEARCH-09-1 기록 하나를 지워도 나머지는 그대로이고 목록은 열려 있다. 마지막 기록을 지우면 닫힌다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchAll(page, ['하루키', '김영하', '한강'])

  await expectHistory(page, ['한강', '김영하', '하루키'])
  await getHistoryButton(page, '김영하 삭제').click()
  await expect(getHistory(page).getByRole('listitem')).toHaveText(['한강', '하루키'])

  await getHistoryButton(page, '한강 삭제').click()
  await getHistoryButton(page, '하루키 삭제').click()
  await expect(getHistory(page)).toBeHidden()

  await page.reload()
  await getSearchInput(page).click()
  await expect(getBook(page, '한강 1권')).toBeVisible()
  await expect(getHistory(page)).toBeHidden()
})

test('SEARCH-10-1 브라우저를 다시 열어도 검색 기록이 남아 있다', async ({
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
    const page = await context.newPage()
    await mockBooks(page)
    await page.goto('/')
    return { context, page }
  }

  const first = await openBrowser()
  await searchAll(first.page, ['하루키', '김영하'])
  await expectHistory(first.page, ['김영하', '하루키'])
  await first.context.close()

  const second = await openBrowser()
  await expectHistory(second.page, ['김영하', '하루키'])
  await second.context.close()
})
