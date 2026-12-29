import { HttpError, NetworkError } from '@repo/http'

import {
  MAX_PAGE,
  SEARCH_TARGETS,
  UNAVAILABLE_CODES,
} from '@/features/book/search/constant'
import type { SearchFailure } from '@/features/book/search/type'
import { parsePageNumber } from '@/features/book/shared/transform'
import type {
  BookListRequest,
  BookListResponse,
} from '@/server/book/search/book-list/contract'

/** 주소의 페이지 번호를 요청할 수 있는 값으로 맞춘다. (APP-08) */
export const parsePage = (value: string | null) =>
  Math.min(parsePageNumber(value), MAX_PAGE)

/** 정한 검색 조건이 아니면 전체 검색으로 본다. (SEARCH-04) */
const parseTarget = (value: string | null) =>
  SEARCH_TARGETS.find((target) => target.value === value)?.value

/** 검색 전에는 검색어가 비어 있다. */
export const parseSearchCondition = (searchParams: URLSearchParams): BookListRequest => ({
  query: searchParams.get('query')?.trim() ?? '',
  target: parseTarget(searchParams.get('target')),
  page: parsePage(searchParams.get('page')),
})

export const createSearchAddress = ({ query, target, page }: BookListRequest) =>
  `/?${new URLSearchParams({ query, ...(target && { target }), page: String(page) })}`

/** 페이지만 다른 검색도 같은 검색이다. */
export const isSameSearch = (a: BookListRequest, b: BookListRequest) =>
  a.query === b.query && a.target === b.target

/** 요청한 페이지를 보여줄 수 없으면 대신 보여줄 페이지를 고른다. (APP-08, SEARCH-03) */
export const choosePage = (page: number, { lastPage, books }: BookListResponse) => {
  if (page > lastPage) return lastPage
  return books.length === 0 ? 1 : page
}

export const classifyFailure = (error: Error | null): SearchFailure => {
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
