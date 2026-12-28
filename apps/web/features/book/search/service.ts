import { createHttpClient } from '@repo/http'

import type {
  BookListRequest,
  BookListResponse,
} from '@/server/book/search/book-list/contract'

export {
  addSearchKeyword,
  getSearchHistory,
  removeSearchKeyword,
} from '@/database/searchHistory/storage'

// BFF가 Kakao를 3초까지 기다리므로, 시간 초과를 전달받을 수 있게 더 오래 기다린다.
const bffClient = createHttpClient({ baseUrl: '/api', timeoutMs: 5000 })

export const fetchBookList = (
  { query, target, page }: BookListRequest,
  signal: AbortSignal,
) => {
  const params = new URLSearchParams({
    query,
    ...(target && { target }),
    page: String(page),
  })
  return bffClient.get<BookListResponse>(`/book/search/book-list?${params}`, { signal })
}

/** 요청이 먼저 끝나도 정한 시간이 지난 뒤에 성공이나 실패를 알린다. */
export const waitAtLeast = async <T>(request: Promise<T>, minMs: number) => {
  const timer = new Promise((resolve) => setTimeout(resolve, minMs))
  await Promise.allSettled([request, timer])
  return request
}
