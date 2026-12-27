import { createHttpClient } from '@repo/http'

import type {
  BookListRequest,
  BookListResponse,
} from '@/server/book/search/book-list/contract'

// BFF가 Kakao를 3초까지 기다리므로, 시간 초과를 전달받을 수 있게 더 오래 기다린다.
const bffClient = createHttpClient({ baseUrl: '/api', timeoutMs: 5000 })

export const fetchBookList = ({ query, page }: BookListRequest, signal: AbortSignal) => {
  const params = new URLSearchParams({ query, page: String(page) })
  return bffClient.get<BookListResponse>(`/book/search/book-list?${params}`, { signal })
}
