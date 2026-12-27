import type { BookListRequest } from '@/server/book/search/book-list/contract'

/** 주소에 담긴 검색 조건. 아직 검색하지 않았으면 query가 비어 있다 */
export type SearchCondition = BookListRequest

export type SearchFailure = 'offline' | 'unavailable' | 'failed'
