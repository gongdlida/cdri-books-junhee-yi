import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const searchInput = (page: Page) => page.getByRole('textbox', { name: '검색어' })

export const search = async (page: Page, query: string) => {
  await searchInput(page).fill(query)
  await searchInput(page).press('Enter')
}

export const bookList = (page: Page) => page.getByRole('list', { name: '도서 검색 결과' })

export const books = (page: Page) => bookList(page).getByRole('listitem')

export const book = (page: Page, title: string) =>
  page.getByRole('heading', { name: title, exact: true })

export const pagination = (page: Page) => page.getByRole('navigation', { name: '페이지' })

export const pageButton = (page: Page, name: string) =>
  pagination(page).getByRole('button', { name, exact: true })

export const expectCurrentPage = (page: Page, number: number) =>
  expect(pageButton(page, `${number}페이지`)).toHaveAttribute('aria-current', 'page')

export const emptyText = (page: Page) => page.getByText('검색된 결과가 없습니다.')

export const searchingText = (page: Page) => page.getByText('검색 중…')

export const failedText = (page: Page) =>
  page.getByText('검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요')

export const retryButton = (page: Page) => page.getByRole('button', { name: '다시 시도' })
