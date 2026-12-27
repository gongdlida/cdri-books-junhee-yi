import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { MAX_PAGE } from './constant'

/** 주소의 페이지 번호를 요청할 수 있는 값으로 맞춘다. (APP-08) */
export const parsePage = (value: string | null) => {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return Math.min(page, MAX_PAGE)
}

/** 주소에서 검색 조건을 읽는다. 검색 전에는 검색어가 비어 있다. */
export const parseSearchCondition = (searchParams: URLSearchParams): BookListRequest => ({
  query: searchParams.get('query')?.trim() ?? '',
  page: parsePage(searchParams.get('page')),
})

export const createSearchAddress = ({ query, page }: BookListRequest) => {
  const params = new URLSearchParams({ query })
  if (page > 1) params.set('page', String(page))
  return `/?${params}`
}
