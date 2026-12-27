import { expect } from '@playwright/test'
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

export const getRetryButton = (page: Page) =>
  page.getByRole('button', { name: '다시 시도' })
