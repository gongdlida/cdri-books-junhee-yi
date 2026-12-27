import 'server-only'

import type { KakaoBookSearch } from '@/server/upstream/kakao/schema'

import { MAX_PAGE, PAGE_SIZE } from './constant'
import type { BookListResponse } from './contract'

const getLastPage = ({ meta, documents }: KakaoBookSearch, page: number) => {
  const calculated = Math.ceil(meta.total_count / PAGE_SIZE)
  const lastPage = Math.min(Math.max(calculated, 1), MAX_PAGE)
  // 중복된 책이 빠지면 계산보다 일찍 끝난다.
  return meta.is_end && documents.length > 0 ? Math.min(page, lastPage) : lastPage
}

export const createBookListResponse = (
  result: KakaoBookSearch,
  page: number,
): BookListResponse => ({
  totalCount: result.meta.total_count,
  lastPage: getLastPage(result, page),
  books: result.documents.map(({ url, title, authors }, index) => ({
    id: url ?? `${page}-${index}`,
    title,
    authors,
  })),
})
