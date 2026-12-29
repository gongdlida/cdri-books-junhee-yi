import { expect, test } from '@playwright/test'

import {
  createBooks,
  expectFavorite,
  getBook,
  getBooks,
  getPageButton,
  getSearchInput,
  mockBookList,
} from '@/tests/e2e/book/helper'
import { tabTo } from '@/tests/e2e/helper'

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
