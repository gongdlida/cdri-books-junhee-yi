import type { Page } from '@playwright/test'

export const getSearchInput = (page: Page) =>
  page.getByRole('textbox', { name: '검색어' })

export const search = async (page: Page, query: string) => {
  await getSearchInput(page).fill(query)
  await getSearchInput(page).press('Enter')
}

export const getBookList = (page: Page) =>
  page.getByRole('list', { name: '도서 검색 결과' })

export const getBooks = (page: Page) => getBookList(page).getByRole('listitem')

export const getBook = (page: Page, title: string) =>
  page.getByRole('heading', { name: title, exact: true })

export const getEmptyText = (page: Page) => page.getByText('검색된 결과가 없습니다.')

export const getSearchingText = (page: Page) => page.getByText('검색 중…')
