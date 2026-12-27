import { HttpError, NetworkError } from '@repo/http'

import type { BookListResponse } from '@/server/book/search/book-list/contract'

import { MAX_PAGE, UNAVAILABLE_CODES } from './constant'
import type { SearchCondition, SearchFailure } from './type'

/** 주소의 페이지 번호를 요청할 수 있는 값으로 맞춘다. (APP-08) */
export const parsePage = (value: string | null) => {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return Math.min(page, MAX_PAGE)
}

export const createSearchAddress = ({ query, page }: SearchCondition) => {
  const params = new URLSearchParams({ query })
  if (page > 1) params.set('page', String(page))
  return `/?${params}`
}

/** 요청한 페이지를 보여줄 수 없으면 대신 보여줄 페이지를 고른다. (APP-08, SEARCH-03) */
export const choosePage = (page: number, { lastPage, books }: BookListResponse) => {
  if (page > lastPage) return lastPage
  return books.length === 0 ? 1 : page
}

export const classifyFailure = (error: Error): SearchFailure => {
  if (error instanceof NetworkError) return 'offline'
  if (!(error instanceof HttpError)) return 'failed'

  const { body } = error
  const isUnavailable =
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    UNAVAILABLE_CODES.some((code) => code === body.code)
  return isUnavailable ? 'unavailable' : 'failed'
}
