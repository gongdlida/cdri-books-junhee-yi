import { MAX_PAGE } from './constant'
import type { SearchCondition } from './type'

/** 주소의 페이지 번호를 요청할 수 있는 값으로 맞춘다. (APP-08) */
export const parsePage = (value: string | null) => {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return Math.min(page, MAX_PAGE)
}

export const parseSearchCondition = (searchParams: URLSearchParams): SearchCondition => ({
  query: searchParams.get('query')?.trim() ?? '',
  page: parsePage(searchParams.get('page')),
})

export const createSearchAddress = ({ query, page }: SearchCondition) => {
  const params = new URLSearchParams({ query })
  if (page > 1) params.set('page', String(page))
  return `/?${params}`
}
