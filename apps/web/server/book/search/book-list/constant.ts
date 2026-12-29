import 'server-only'

import type { SearchTarget } from '@/server/book/search/book-list/contract'

export const PAGE_SIZE = 10

/** Kakao가 받는 페이지 번호의 최댓값 */
export const MAX_PAGE = 50

export const SEARCH_TARGETS = [
  'title',
  'person',
  'publisher',
] as const satisfies SearchTarget[]
