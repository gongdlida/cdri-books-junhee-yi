import type { SearchFailure } from '@/features/book/search/type'
import type { SearchTarget } from '@/server/book/search/book-list/contract'
import type { ErrorCode } from '@/server/common/contract'

export const RESULT_LABEL = '도서 검색 결과'

export const EMPTY_MESSAGE = '검색된 결과가 없습니다.'

/** 주소에 넣을 수 있는 페이지 번호의 최댓값 */
export const MAX_PAGE = 50

/** 상세 검색에서 고르는 검색 조건. 처음 값은 첫 번째다. (SEARCH-13) */
export const SEARCH_TARGETS = [
  { value: 'title', label: '제목' },
  { value: 'person', label: '저자명' },
  { value: 'publisher', label: '출판사' },
] as const satisfies { value: SearchTarget; label: string }[]

/** 불러오는 동안 보여줄 스켈레톤의 줄 수 (SEARCH-17-14) */
export const SKELETON_ROW_COUNT = 10

/** 스켈레톤이 보이면 번쩍이지 않게 유지하는 최소 시간 (SEARCH-17-11) */
export const MIN_SKELETON_MS = 500

/** 다시 시도해도 해결되지 않는 오류 (D-26) */
export const UNAVAILABLE_CODES = [
  'QUOTA_EXCEEDED',
  'SERVICE_UNAVAILABLE',
] satisfies ErrorCode[]

export const FAILURES: Record<SearchFailure, { message: string; canRetry: boolean }> = {
  offline: { message: '인터넷 연결을 확인해 주세요', canRetry: true },
  unavailable: { message: '지금은 검색할 수 없어요', canRetry: false },
  failed: {
    message: '검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요',
    canRetry: true,
  },
}
