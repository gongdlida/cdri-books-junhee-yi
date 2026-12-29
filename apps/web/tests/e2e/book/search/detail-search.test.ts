import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import {
  createBooks,
  createErrorReply,
  createGate,
  expectCurrentPage,
  expectDetail,
  expectHistory,
  expectSearchingOnScreen,
  expectSkeleton,
  getBook,
  getBookList,
  getBooks,
  getDetailButton,
  getDetailInput,
  getDetailSubmit,
  getEmptyText,
  getHistory,
  getPageButton,
  getPagination,
  getSearchingText,
  getSearchInput,
  getTargetSelect,
  mockBookList,
  search,
  searchDetail,
} from '@/tests/e2e/book/helper'
import { expectAtTop, readBox } from '@/tests/e2e/helper'

const getDetailPopup = (page: Page) => page.getByRole('dialog', { name: '상세 검색' })

const chooseTarget = async (page: Page, name: string) => {
  await getTargetSelect(page).click()
  await page.getByRole('option', { name }).click()
}

const TARGET_NAMES = { title: '제목', person: '저자명', publisher: '출판사' }

/** 책의 제목으로 어떤 조건의 결과인지 구분할 수 있게 한다. */
const mockBooks = (page: Page) =>
  mockBookList(page, (request) => {
    const name = request.target ? `${TARGET_NAMES[request.target]} ` : ''
    return createBooks({ ...request, query: `${name}${request.query}`, totalCount: 21 })
  })

const getOptions = (page: Page) => page.getByRole('option')

/** 건수 앞의 글자다. 조건, 검색어, `검색 결과`의 조각으로 나뉘어 있어도 이어진 글자로 찾는다. */
const getLabel = (page: Page, text: string) => page.getByText(text, { exact: true })

/** 글자가 건수의 왼쪽에, 건수와 같은 줄에 있는지 확인한다. */
const expectBeforeCount = async (label: Locator, count: Locator) => {
  const labelBox = await readBox(label)
  const countBox = await readBox(count)
  expect(labelBox.y).toBe(countBox.y)
  expect(labelBox.height).toBe(countBox.height)
  expect(labelBox.x + labelBox.width).toBeLessThan(countBox.x)
}

/**
 * 요소가 사라지거나 그 안이 바뀐 횟수를 센다. 잠깐 사라졌다 다시 생긴 것도 찾는다.
 * 조각으로 나뉜 글자는 화면에서 한 줄로 읽히지 않아 `watchText`로 찾지 못한다.
 */
const watchChanges = async (target: Locator) => {
  const changes = await target.evaluateHandle((node) => {
    const count = { value: 0 }
    new MutationObserver((records) => {
      count.value += records.filter(
        (record) =>
          node.contains(record.target) ||
          [...record.removedNodes].some((removed) => removed.contains(node)),
      ).length
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
    return count
  })
  return async () => (await changes.jsonValue()).value
}

test('SEARCH-04-2 주소의 검색 조건이 잘못되면 그 검색어의 전체 검색 결과가 보인다', async ({
  page,
}) => {
  const requests: string[] = []
  await mockBooks(page)
  page.on('request', (request) => {
    if (request.url().includes('/api/')) requests.push(request.url())
  })
  await page.goto('/?query=하루키&target=isbn')

  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
  expect(requests).toHaveLength(1)
  expect(requests[0]).not.toContain('target')
  await expectDetail(page, '제목', '')
})

test('SEARCH-11-1 상세검색을 누르면 버튼 아래에 팝업이 보이고 바로 글자를 입력할 수 있다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await getDetailButton(page).click()

  await expect(getDetailPopup(page)).toBeVisible()
  const button = await readBox(getDetailButton(page))
  const popup = await readBox(getDetailPopup(page))
  expect(popup.y).toBe(button.y + button.height + 15)

  await expect(getDetailInput(page)).toBeFocused()
  await page.keyboard.type('book')
  await expect(getDetailInput(page)).toHaveValue('book')
})

test('SEARCH-11-1 화면이 낮아도 팝업은 버튼 아래에 보이고, 스크롤해서 검색할 수 있다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await getDetailButton(page).click()

  const button = await readBox(getDetailButton(page))
  const popup = await readBox(getDetailPopup(page))
  expect(popup.y).toBeGreaterThan(button.y + button.height)
  await getDetailInput(page).fill('하루키')
  await getDetailSubmit(page).click()
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
})

test('SEARCH-11-2 상세 검색을 한 뒤 팝업을 다시 열면 그 조건과 검색어가 들어 있고, 새로고침한 뒤에도 같다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await getDetailButton(page).click()
  await chooseTarget(page, '저자명')
  await getDetailInput(page).fill(' 하루키 ')
  await getDetailSubmit(page).click()
  await expect(getBook(page, '저자명 하루키 1권')).toBeVisible()
  await expectDetail(page, '저자명', '하루키')

  await page.reload()
  await expect(getBook(page, '저자명 하루키 1권')).toBeVisible()
  await expectDetail(page, '저자명', '하루키')
})

const CLOSINGS = [
  {
    name: '닫기 버튼',
    close: (page: Page) => page.getByRole('button', { name: '닫기' }).click(),
  },
  { name: 'Esc', close: (page: Page) => page.keyboard.press('Escape') },
  {
    name: '바깥 클릭',
    close: (page: Page) =>
      page.getByRole('heading', { name: '도서 검색', exact: true }).click(),
  },
]

for (const { name, close } of CLOSINGS) {
  test(`SEARCH-12-1 SEARCH-12-3 ${name}으로 팝업을 닫으면 검색하지 않고, 다시 열면 고치기 전의 조건과 검색어가 보인다`, async ({
    page,
  }) => {
    const requests = await mockBooks(page)
    await page.goto('/?query=하루키&target=person&page=1')
    await expect(getBook(page, '저자명 하루키 1권')).toBeVisible()
    const address = page.url()

    await getDetailButton(page).click()
    await chooseTarget(page, '출판사')
    await getDetailInput(page).fill('민음사')
    await close(page)
    await expect(getDetailPopup(page)).toBeHidden()

    await expect(page).toHaveURL(address)
    await expect(getBook(page, '저자명 하루키 1권')).toBeVisible()
    await expectDetail(page, '저자명', '하루키')
    expect(requests).toEqual([{ query: '하루키', target: 'person', page: 1 }])
  })
}

for (const { name, close } of CLOSINGS.slice(0, 2)) {
  test(`SEARCH-12-2 ${name}으로 팝업을 닫은 뒤 바로 Enter를 누르면 팝업이 다시 열린다`, async ({
    page,
  }) => {
    await page.goto('/')
    await getDetailButton(page).click()
    await expect(getDetailInput(page)).toBeFocused()
    await close(page)
    await expect(getDetailPopup(page)).toBeHidden()
    await expect(getDetailButton(page)).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(getDetailPopup(page)).toBeVisible()
  })
}

test('SEARCH-13-1 검색 조건으로 제목, 저자명, 출판사를 각각 골라 검색할 수 있고, 목록에는 고르지 않은 나머지만 보인다', async ({
  page,
}) => {
  const requests = await mockBooks(page)
  await page.goto('/')
  const submit = async (title: string) => {
    await getDetailInput(page).fill('하루키')
    await getDetailSubmit(page).click()
    await expect(getBook(page, title)).toBeVisible()
  }

  await expectDetail(page, '제목', '')
  await submit('제목 하루키 1권')

  for (const { name, others } of [
    { name: '저자명', others: ['저자명', '출판사'] },
    { name: '출판사', others: ['제목', '출판사'] },
    { name: '제목', others: ['제목', '저자명'] },
  ]) {
    await getDetailButton(page).click()
    await getTargetSelect(page).click()
    await expect(getOptions(page)).toHaveText(others)
    await page.getByRole('option', { name }).click()
    await expect(getTargetSelect(page)).toHaveText(name)
    await submit(`${name} 하루키 1권`)
  }
  expect(requests.slice(0, 3)).toEqual([
    { query: '하루키', target: 'title', page: 1 },
    { query: '하루키', target: 'person', page: 1 },
    { query: '하루키', target: 'publisher', page: 1 },
  ])
})

test('키보드로 검색 조건을 고르고, 목록에서 Esc를 누르면 목록만 닫힌다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await getDetailButton(page).press('Enter')
  await expect(getDetailInput(page)).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(getTargetSelect(page)).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('option', { name: '저자명' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(getOptions(page)).toHaveCount(0)
  await expect(getDetailPopup(page)).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('option', { name: '저자명' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(getTargetSelect(page)).toHaveText('출판사')

  await page.keyboard.press('Tab')
  await page.keyboard.type('a')
  await page.keyboard.press('Tab')
  await expect(getDetailSubmit(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getBook(page, '출판사 a 1권')).toBeVisible()
})

/** 전체 검색의 2페이지에서 상세 검색을 하고, 팝업이 닫히고 결과가 1페이지부터 바뀌는지 확인한다. */
const expectSearched = async (page: Page, submit: () => Promise<void>) => {
  await mockBooks(page)
  await page.goto('/?query=하루키&page=2')
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await getDetailButton(page).click()
  await getDetailInput(page).fill('고양이')
  await submit()

  await expect(getDetailPopup(page)).toBeHidden()
  await expect(getBook(page, '제목 고양이 1권')).toBeVisible()
  await expect(getBook(page, '하루키 11권')).toBeHidden()
  await expectCurrentPage(page, 1)
}

test('SEARCH-14-1 검색하기를 누르면 팝업이 닫히고 결과가 바뀐다', async ({ page }) => {
  await expectSearched(page, () => getDetailSubmit(page).click())
})

test('SEARCH-14-3 입력란에서 Enter를 눌러도 팝업이 닫히고 결과가 바뀐다', async ({
  page,
}) => {
  await expectSearched(page, () => getDetailInput(page).press('Enter'))
})

test('SEARCH-14-2 검색어가 비어 있거나 공백뿐이면 검색하기를 눌러도 팝업이 그대로 있다', async ({
  page,
}) => {
  const requests = await mockBooks(page)
  await page.goto('/')
  await getDetailButton(page).click()

  for (const query of ['', '   ']) {
    await getDetailInput(page).fill(query)
    await getDetailSubmit(page).click()
    await expect(getDetailPopup(page)).toBeVisible()
    await expect(page).toHaveURL('/')
  }
  expect(requests).toEqual([])
})

test('SEARCH-14-4 제목, 저자명, 출판사로 상세 검색하면 건수 앞에 그 조건과 검색어가 보이고, 결과가 0건이어도 같다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: request.target === 'person' ? 0 : 21 }),
  )
  await page.goto('/')

  // 팝업에는 고르지 않은 조건만 있어, 처음 값인 제목을 먼저 고르지 않는다.
  for (const { name, count } of [
    { name: '출판사', count: '총 21건' },
    { name: '제목', count: '총 21건' },
    { name: '저자명', count: '총 0건' },
  ]) {
    await getDetailButton(page).click()
    await chooseTarget(page, name)
    await getDetailInput(page).fill('달팽이')
    await getDetailSubmit(page).click()

    const label = getLabel(page, `${name} '달팽이' 검색 결과`)
    await expect(label).toBeVisible()
    await expect(page.getByText(count)).toBeVisible()
    await expectBeforeCount(label, page.getByText(count))
    await expect(page.getByText('도서 검색 결과')).toBeHidden()
  }
  await expect(getEmptyText(page)).toBeVisible()
})

test('SEARCH-14-5 상세 검색 결과에서 페이지를 옮기거나 새로고침해도 조건과 검색어가 그대로 보이고, 다음 페이지를 불러오는 동안에도 사라지거나 움직이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request, attempt) => {
    // 새로고침한 뒤에는 기다리지 않는다.
    if (request.page === 2 && attempt === 1) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await searchDetail(page, '달팽이')
  const label = getLabel(page, "제목 '달팽이' 검색 결과")
  await expect(page.getByText('총 21건')).toBeVisible()
  const shown = await readBox(label)
  const countChanges = await watchChanges(label)

  await getPageButton(page, '2페이지').click()
  await expectSkeleton(page)
  await expectAtTop(page)
  expect(await readBox(label)).toEqual(shown)

  gate.open()
  await expect(getBook(page, '달팽이 11권')).toBeVisible()
  expect(await readBox(label)).toEqual(shown)
  expect(await countChanges()).toBe(0)

  await page.reload()
  await expect(getBook(page, '달팽이 11권')).toBeVisible()
  await expectAtTop(page)
  expect(await readBox(label)).toEqual(shown)
})

const LONG_QUERY = '달팽이는 느리지만 going, 꾸준히 걸어가는 길고 긴 여행'

test('SEARCH-14-6 화면 폭 320px에서 긴 검색어로 상세 검색하면 검색어만 말줄임으로 보이고, 조건과 검색 결과, 건수는 한 줄에 모두 보인다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 12345 }))
  await page.goto('/')
  // 이름이 가장 긴 조건으로 확인한다.
  await getDetailButton(page).click()
  await chooseTarget(page, '출판사')
  await getDetailInput(page).fill(LONG_QUERY)
  await getDetailSubmit(page).click()
  const count = page.getByText('총 12,345건')
  await expect(count).toBeVisible()

  const query = getLabel(page, LONG_QUERY)
  await expect(query).toHaveCSS('text-overflow', 'ellipsis')
  // 세로로는 자르지 않아야 g와 쉼표의 아래쪽이 보인다.
  await expect(query).toHaveCSS('overflow-y', 'visible')
  // 화면 낭독기는 줄이지 않은 검색어를 읽는다.
  await expect(getLabel(page, `출판사 '${LONG_QUERY}' 검색 결과`)).toBeVisible()

  // 왼쪽부터 조건, 검색어, `검색 결과`, 건수가 한 줄에 겹치지 않고 놓이고, 검색어만 줄어든다.
  const { y } = await readBox(count)
  let right = 16
  for (const piece of [
    getLabel(page, "출판사 '"),
    query,
    getLabel(page, "' 검색 결과"),
    count,
  ]) {
    const box = await readBox(piece)
    expect(box).toMatchObject({ y, height: 16 })
    // 브라우저에 따라 1px보다 작은 차이가 난다.
    expect(box.x).toBeGreaterThan(right - 1)
    right = box.x + box.width
    expect(await piece.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(
      piece === query,
    )
  }
  expect(right).toBeLessThanOrEqual(320 - 16)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320)
})

test('SEARCH-14-7 상세 검색을 한 뒤 전체 검색을 하면 건수 앞에 도서 검색 결과가 보이고, 건수 줄과 목록의 자리는 그대로다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  const readPositions = async (label: Locator) => ({
    label: await readBox(label),
    count: await readBox(page.getByText('총 21건')),
    list: await readBox(getBookList(page)),
  })

  await searchDetail(page, '달팽이')
  const detailLabel = getLabel(page, "제목 '달팽이' 검색 결과")
  await expect(getBook(page, '제목 달팽이 1권')).toBeVisible()
  const detail = await readPositions(detailLabel)

  await search(page, '달팽이')
  const label = getLabel(page, '도서 검색 결과')
  await expect(getBook(page, '달팽이 1권')).toBeVisible()
  await expect(label).toBeVisible()
  await expect(detailLabel).toBeHidden()
  await expectBeforeCount(label, page.getByText('총 21건'))

  // 글자의 폭만 다르다.
  const all = await readPositions(label)
  const { x, y, height } = detail.label
  expect(all.label).toMatchObject({ x, y, height })
  expect(all.count).toMatchObject({ y: detail.count.y, height: detail.count.height })
  expect(all.list).toEqual(detail.list)
})

test('상세 검색의 결과를 기다리는 동안에도 조건과 검색어가 보이고, 결과가 와도 움직이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await searchDetail(page, '달팽이')
  const label = getLabel(page, "제목 '달팽이' 검색 결과")

  await expectSearchingOnScreen(page, true)
  await expectBeforeCount(label, getSearchingText(page))
  const shown = await readBox(label)
  const countChanges = await watchChanges(label)

  gate.open()
  await expect(page.getByText('총 21건')).toBeVisible()
  expect(await readBox(label)).toEqual(shown)
  expect(await countChanges()).toBe(0)
})

test('상세 검색이 실패하면 조건과 검색어도 건수와 함께 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, () => createErrorReply(429, 'QUOTA_EXCEEDED'))
  await page.goto('/?query=달팽이&target=title&page=1')

  await expect(page.getByText('지금은 검색할 수 없어요')).toBeVisible()
  await expect(page.getByRole('main').getByText('달팽이')).toBeHidden()
  await expect(page.getByRole('main').getByText('검색 결과')).toBeHidden()
  await expect(page.getByText(/총 .*건/)).toBeHidden()
})

test('팝업의 입력란에서 Enter를 누르고 있어도 한 번만 검색하고 팝업이 다시 열리지 않는다', async ({
  page,
}) => {
  const requests = await mockBooks(page)
  await page.goto('/')
  await getDetailButton(page).click()
  await getDetailInput(page).fill('하루키')
  await page.keyboard.down('Enter')
  await expect(getDetailButton(page)).toBeFocused()
  // 떼지 않고 여러 번 누르면 브라우저는 누르고 있는 것으로 본다.
  await page.keyboard.down('Enter')
  await expect(getDetailPopup(page)).toBeHidden()
  await page.keyboard.up('Enter')
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  expect(requests).toHaveLength(1)

  // 팝업을 열며 누르고 있던 Enter로는 검색하지 않는다.
  await page.keyboard.down('Enter')
  await expect(getDetailInput(page)).toBeFocused()
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(getDetailPopup(page)).toBeVisible()
})

test('SEARCH-15-1 상세 검색을 하면 전체 검색창이 비워진다', async ({ page }) => {
  await mockBooks(page)
  await page.goto('/')
  await search(page, '고양이')
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await searchDetail(page, '하루키')
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')

  // 입력만 하고 검색하지 않은 글자도 비운다.
  await getSearchInput(page).fill('김영')
  await searchDetail(page, '한강')
  await expect(getBook(page, '제목 한강 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')
})

test('SEARCH-15-2 상세 검색 결과에서 새로고침하거나 그 주소로 접속해도 전체 검색창은 비어 있다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await searchDetail(page, '하루키')
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await page.reload()
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')

  await page.goto('/?query=한강&target=publisher')
  await expect(getBook(page, '출판사 한강 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('')
})

test('SEARCH-16-1 상세 검색에 이어서 전체 검색을 하면 상세 검색의 조건은 제목, 검색어는 빈 값이 된다', async ({
  page,
}) => {
  const requests = await mockBooks(page)
  await page.goto('/?query=하루키&target=person')
  await expect(getBook(page, '저자명 하루키 1권')).toBeVisible()

  // 검색어가 같아도 전체 검색은 다른 검색이다.
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getBook(page, '저자명 하루키 1권')).toBeHidden()
  await expectDetail(page, '제목', '')
  expect(requests.at(-1)).toEqual({ query: '하루키', page: 1 })
})

test('검색어가 같고 조건만 다른 검색을 기다리는 동안 이전 검색의 책과 총 건수, 페이지 번호가 보이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.target === 'title') await gate.opened
    return createBooks({ ...request, totalCount: request.target ? 35 : 21 })
  })
  await page.goto('/?query=하루키')
  await expect(page.getByText('총 21건')).toBeVisible()
  await searchDetail(page, '하루키')

  await expectSearchingOnScreen(page, true)
  await expectSkeleton(page)
  await expect(page.getByText(/총 .*건/)).toBeHidden()
  await expect(getPagination(page)).toBeHidden()

  gate.open()
  await expect(page.getByText('총 35건')).toBeVisible()
})

test('상세 검색에서 페이지를 옮기고 뒤로 가도 검색 조건이 유지된다', async ({ page }) => {
  const requests = await mockBooks(page)
  await page.goto('/')
  await searchDetail(page, '하루키')
  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '제목 하루키 11권')).toBeVisible()
  await expect(page).toHaveURL(/target=title&page=2$/)

  await page.goBack()
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(getEmptyText(page)).toBeVisible()
  expect(requests.map(({ target }) => target)).toEqual(['title', 'title'])
})

test('상세 검색의 페이지 번호가 마지막을 넘으면 검색 조건을 유지한 채 바로잡는다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/?query=하루키&target=person&page=50')
  await expect(getBook(page, '저자명 하루키 21권')).toBeVisible()
  await expect(page).toHaveURL(/target=person&page=3$/)
})

test('상세 검색 결과에서 찜한 책은 다른 검색을 했다가 돌아와도 채워진 하트로 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  const heart = getBooks(page).first().getByRole('button', { name: '찜하기' })
  await searchDetail(page, '하루키')
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
  await heart.click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')

  await search(page, '고양이')
  await expect(getBook(page, '고양이 1권')).toBeVisible()
  await expect(heart).toHaveAttribute('aria-pressed', 'false')

  await searchDetail(page, '하루키')
  await expect(getBook(page, '제목 하루키 1권')).toBeVisible()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
})

test('기록 목록과 팝업은 함께 열리지 않고, Esc와 바깥 클릭은 열려 있는 것만 닫는다', async ({
  page,
}) => {
  await mockBooks(page)
  await page.goto('/')
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()

  await expectHistory(page, ['하루키'])
  await getDetailButton(page).click()
  await expect(getDetailPopup(page)).toBeVisible()
  await expect(getHistory(page)).toBeHidden()

  await getSearchInput(page).click()
  await expect(getDetailPopup(page)).toBeHidden()
  await expect(getHistory(page)).toBeVisible()
  await expect(getSearchInput(page)).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(getHistory(page)).toBeHidden()
  await expect(getDetailPopup(page)).toBeHidden()

  // 팝업을 Esc로 닫아도 기록 목록이 열리지 않는다.
  await getDetailButton(page).click()
  await page.keyboard.press('Escape')
  await expect(getDetailPopup(page)).toBeHidden()
  await expect(getHistory(page)).toBeHidden()
})

for (const width of [320, 767, 768, 1440]) {
  test(`화면 폭 ${width}px에서 팝업이 정한 폭으로 보이고 가로로 넘치지 않는다`, async ({
    page,
  }) => {
    await mockBooks(page)
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/?query=하루키')
    await expect(getBooks(page)).toHaveCount(10)
    await getDetailButton(page).click()

    const button = await readBox(getDetailButton(page))
    const popup = await readBox(getDetailPopup(page))
    if (width < 768) {
      expect(popup).toMatchObject({ x: 16, width: width - 32 })
    } else {
      expect(popup.width).toBe(360)
      expect(popup.x + popup.width).toBeCloseTo(button.x + button.width, 0)
    }

    // 양옆 안쪽 여백 24px을 넘지 않는다.
    const input = await readBox(getDetailInput(page))
    expect(input.x + input.width).toBeLessThanOrEqual(popup.x + popup.width - 24)
    await getTargetSelect(page).click()
    await expect(getOptions(page)).toHaveCount(2)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

test('팝업의 입력란을 선택해도 테두리가 보이지 않는다', async ({ page }) => {
  await page.goto('/')
  await getDetailButton(page).click()
  await expect(getDetailInput(page)).toBeFocused()
  await expect(getDetailInput(page)).toHaveCSS('outline-style', 'none')
  await expect(getDetailPopup(page)).toHaveCSS('outline-style', 'none')
})

for (const width of [1440, 1920]) {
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
