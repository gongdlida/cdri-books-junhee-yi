import { expect, test } from '@playwright/test'

import { createBooks, createGate, mockBookList } from './book-list-api'
import {
  book,
  books,
  emptyText,
  expectCurrentPage,
  pageButton,
  pagination,
  search,
  searchingText,
  searchInput,
} from './screen'

test('APP-01-1 SEARCH-01-1 검색하면 책 10개와 저자, 총 건수가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, '하루키')

  await expect(books(page)).toHaveCount(10)
  await expect(books(page).first()).toContainText('하루키 1권')
  await expect(books(page).first()).toContainText('무라카미 하루키, 양억관')
  await expect(page.getByText('총 21건')).toBeVisible()
})

test('APP-02-1 한 페이지에 10권이 보여도 총 건수는 전체 권수다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 11 }))
  await page.goto('/?query=하루키')
  await expect(books(page)).toHaveCount(10)
  await expect(page.getByText('총 11건')).toBeVisible()
})

test('APP-02-2 SEARCH-03-6 500권을 넘으면 50페이지까지만 이동하고 총 건수는 전체를 보여준다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 12345 }))
  await page.goto('/?query=하루키&page=49')
  await expect(page.getByText('총 12,345건')).toBeVisible()

  await pageButton(page, '다음').click()
  await expect(book(page, '하루키 500권')).toBeVisible()
  await expectCurrentPage(page, 50)
  await expect(pageButton(page, '다음')).toBeDisabled()
  await expect(pageButton(page, '51페이지')).toBeHidden()
})

test('SEARCH-01-2 한글을 조합하다 Enter를 눌러도 한 번만, 입력한 글자 그대로 검색한다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/')
  await searchInput(page).focus()

  // 한글 입력기처럼 마지막 글자를 조합하는 중에 Enter를 누른다.
  const keyboard = await page.context().newCDPSession(page)
  await keyboard.send('Input.insertText', { text: '하루' })
  await keyboard.send('Input.imeSetComposition', {
    text: '키',
    selectionStart: 1,
    selectionEnd: 1,
  })
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')

  await keyboard.send('Input.insertText', { text: '키' })
  await page.keyboard.press('Enter')
  await expect(book(page, '하루키 1권')).toBeVisible()
  await expect(searchInput(page)).toHaveValue('하루키')
  expect(requests).toEqual([{ query: '하루키', page: 1, attempt: 1 }])
})

test('SEARCH-01-3 결과가 없으면 안내가 보이고 검색어는 남아 있다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 0 }))
  await page.goto('/')
  await search(page, '없는 책')

  await expect(page).toHaveURL(/query=/)
  await expect(emptyText(page)).toBeVisible()
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(searchInput(page)).toHaveValue('없는 책')
  await expect(pagination(page)).toBeHidden()
})

test('SEARCH-02-1 비어 있거나 공백만 입력하고 Enter를 누르면 화면이 바뀌지 않는다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 21 }),
  )
  await page.goto('/?query=하루키&page=2')
  await expect(book(page, '하루키 11권')).toBeVisible()
  const address = page.url()

  for (const query of ['', '   ']) {
    await search(page, query)
    await expect(page).toHaveURL(address)
    await expect(book(page, '하루키 11권')).toBeVisible()
    await expect(page.getByText('총 21건')).toBeVisible()
  }
  expect(requests).toHaveLength(1)
})

test('SEARCH-03-1 2페이지를 누르면 11번째 책부터 보이고 목록 처음으로 이동한다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.setViewportSize({ width: 1280, height: 400 })
  await page.goto('/?query=하루키')
  await pageButton(page, '2페이지').click()

  await expect(books(page).first()).toContainText('하루키 11권')
  await expect(books(page).first()).toBeInViewport()
  await expect(page).toHaveURL(/page=2/)
})

test('SEARCH-03-2 새로운 검색을 하면 1페이지부터 보인다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=3')
  await expect(book(page, '하루키 21권')).toBeVisible()
  await search(page, '고양이')

  await expect(book(page, '고양이 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
})

test('SEARCH-03-3 첫 페이지에서는 이전을, 마지막 페이지에서는 다음을 누를 수 없다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 15 }))
  await page.goto('/?query=하루키')
  await expect(pageButton(page, '이전')).toBeDisabled()
  await expect(pageButton(page, '다음')).toBeEnabled()

  await pageButton(page, '다음').click()
  await expect(book(page, '하루키 11권')).toBeVisible()
  await expect(pageButton(page, '이전')).toBeEnabled()
  await expect(pageButton(page, '다음')).toBeDisabled()
})

test('SEARCH-03-4 결과가 10개 이하이면 페이지 번호가 보이지 않는다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 10 }))
  await page.goto('/?query=하루키')
  await expect(books(page)).toHaveCount(10)
  await expect(pagination(page)).toBeHidden()
})

test('SEARCH-03-5 5페이지에서는 번호가 3부터 7까지 보이고, 다음을 누르면 6페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 100 }))
  await page.goto('/?query=하루키&page=5')
  await expect(pagination(page).getByRole('button')).toHaveText([
    '이전',
    '3',
    '4',
    '5',
    '6',
    '7',
    '다음',
  ])

  await pageButton(page, '다음').click()
  await expect(book(page, '하루키 51권')).toBeVisible()
  await expectCurrentPage(page, 6)
})

test('SEARCH-03-7 2페이지가 마지막이라고 알리면 다음을 누를 수 없고 3페이지 번호가 보이지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    createBooks({ ...request, totalCount: 25, lastPage: request.page === 2 ? 2 : 3 }),
  )
  await page.goto('/?query=하루키')
  await expect(pageButton(page, '3페이지')).toBeVisible()
  await pageButton(page, '2페이지').click()

  await expect(book(page, '하루키 11권')).toBeVisible()
  await expect(pageButton(page, '다음')).toBeDisabled()
  await expect(pageButton(page, '3페이지')).toBeHidden()
})

test('SEARCH-03-8 페이지 번호를 눌렀는데 책이 없으면 1페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) =>
    request.page === 3
      ? { body: { totalCount: 50, lastPage: 5, books: [] } }
      : createBooks({ ...request, totalCount: 50 }),
  )
  await page.goto('/?query=하루키&page=2')
  await pageButton(page, '3페이지').click()

  await expect(book(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
  await expect(page).not.toHaveURL(/page=/)
})

test('SEARCH-04-1 2페이지에서 새로고침하면 같은 검색어의 2페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await search(page, 'C++ & 100%')
  await pageButton(page, '2페이지').click()
  await expect(book(page, 'C++ & 100% 11권')).toBeVisible()

  await page.reload()
  await expect(book(page, 'C++ & 100% 11권')).toBeVisible()
  await expect(searchInput(page)).toHaveValue('C++ & 100%')
  await expectCurrentPage(page, 2)
})

test('SEARCH-17-1 페이지를 옮기는 동안 기존 목록이 남아 있고 검색 중이 보인다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    if (request.page === 2) await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/?query=하루키')
  await pageButton(page, '2페이지').click()

  await expect(searchingText(page)).toBeVisible()
  await expect(book(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 2)

  gate.open()
  await expect(book(page, '하루키 11권')).toBeVisible()
  await expect(searchingText(page)).toBeHidden()
})

test('SEARCH-17-2 첫 검색 중에는 결과가 없다는 안내가 보이지 않는다', async ({
  page,
}) => {
  const gate = createGate()
  await mockBookList(page, async (request) => {
    await gate.opened
    return createBooks({ ...request, totalCount: 21 })
  })
  await page.goto('/')
  await search(page, '하루키')

  await expect(searchingText(page)).toBeVisible()
  await expect(emptyText(page)).toBeHidden()
  await expect(page.getByRole('img')).toBeHidden()

  gate.open()
  await expect(book(page, '하루키 1권')).toBeVisible()
})

test('APP-08-1 마지막이 3페이지인데 주소가 99이면 3페이지가 보인다', async ({ page }) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키&page=99')
  await expect(book(page, '하루키 21권')).toBeVisible()
  await expectCurrentPage(page, 3)
})

test('APP-08-2 주소의 페이지 번호가 0이거나 글자이면 1페이지가 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  for (const wrongPage of ['0', 'abc']) {
    await page.goto(`/?query=하루키&page=${wrongPage}`)
    await expect(book(page, '하루키 1권')).toBeVisible()
    await expectCurrentPage(page, 1)
    await expect(page).not.toHaveURL(/page=/)
  }
})

test('APP-08-3 주소가 99이고 마지막 페이지에도 책이 없으면 1페이지가 보인다', async ({
  page,
}) => {
  const requests = await mockBookList(page, (request) =>
    request.page === 1
      ? createBooks({ ...request, totalCount: 40 })
      : { body: { totalCount: 40, lastPage: 4, books: [] } },
  )
  await page.goto('/?query=하루키&page=99')
  await expect(book(page, '하루키 1권')).toBeVisible()
  await expectCurrentPage(page, 1)
  expect(requests.map((request) => request.page)).toEqual([50, 4, 1])
})

test('APP-08-4 주소가 99이면 4로 바뀌고, 뒤로 가기를 눌러도 99로 돌아가지 않는다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 40 }))
  await page.goto('/favorites')
  await page.goto('/?query=하루키&page=99')
  await expect(book(page, '하루키 31권')).toBeVisible()
  await expect(page).toHaveURL(/page=4$/)

  await page.goBack()
  await expect(page).toHaveURL('/favorites')
})
