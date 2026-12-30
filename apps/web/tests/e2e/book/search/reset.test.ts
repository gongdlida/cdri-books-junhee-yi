import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  createBooks,
  expectInitialScreen,
  getBook,
  getHistory,
  getResetButton,
  getSearchInput,
  mockBookList,
  search,
  searchDetail,
} from '@/tests/e2e/book/helper'
import { readBox } from '@/tests/e2e/helper'

const searchBooks = async (page: Page, query: string) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/')
  await expect(getResetButton(page)).toBeHidden()
  await search(page, query)
  await expect(getBook(page, `${query} 1권`)).toBeVisible()
}

test('SEARCH-19-1 SEARCH-19-2 SEARCH-19-3 초기화 버튼을 누르면 검색 전 화면과 검색 기록이 보이고 바로 입력할 수 있다. 뒤로 가면 검색 결과가 보인다', async ({
  page,
}) => {
  await searchBooks(page, '하루키')

  // 검색하지 않고 입력만 한 글자도 지운다.
  await getSearchInput(page).fill('고양이')
  await getResetButton(page).click()
  await expectInitialScreen(page)
  await expect(getResetButton(page)).toBeHidden()
  await expect(getSearchInput(page)).toBeFocused()
  await expect(getHistory(page).getByRole('listitem')).toHaveText(['하루키'])

  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getSearchInput(page)).toHaveValue('하루키')
})

test('SEARCH-19-1 검색하지 않고 입력만 하면 초기화 버튼이 보이지 않는다', async ({
  page,
}) => {
  await page.goto('/')
  await getSearchInput(page).fill('하루키')
  await expect(getResetButton(page)).toBeHidden()
})

test('SEARCH-19-4 상세 검색 결과에서는 초기화 버튼이 보이지 않는다', async ({ page }) => {
  await searchBooks(page, '하루키')
  await expect(getResetButton(page)).toBeVisible()
  await searchDetail(page, '토지')
  await expect(getBook(page, '토지 1권')).toBeVisible()
  await expect(getResetButton(page)).toBeHidden()
})

test('SEARCH-19-5 화면 폭 320px에서 검색어가 길어도 초기화 버튼과 겹치지 않는다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await searchBooks(page, '하루키'.repeat(20))
  const [input, button] = [
    await readBox(getSearchInput(page)),
    await readBox(getResetButton(page)),
  ]
  expect(input.x + input.width).toBeLessThanOrEqual(button.x)
})
