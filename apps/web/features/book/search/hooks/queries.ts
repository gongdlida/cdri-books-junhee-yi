import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'

import { MIN_SKELETON_MS } from '@/features/book/search/constant'
import {
  fetchBookList,
  getSearchHistory,
  waitAtLeast,
} from '@/features/book/search/service'
import { choosePage, isSameSearch } from '@/features/book/search/transform'
import { GUEST_USER_ID } from '@/features/book/shared/constant'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

const createBookListOptions = ({ query, target, page }: BookListRequest) =>
  queryOptions({
    queryKey: ['books', { query, target, page }] as const,
    queryFn: ({ client, queryKey, signal }) => {
      const request = fetchBookList({ query, target, page }, signal)
      // 받아 둔 결과를 다시 불러올 때는 스켈레톤이 보이지 않아 기다리지 않는다. (SEARCH-17-13)
      const isFirstLoad = client.getQueryState(queryKey)?.status === 'pending'
      return isFirstLoad ? waitAtLeast(request, MIN_SKELETON_MS) : request
    },
    // 받은 지 5초가 지나지 않은 결과는 다시 요청하지 않는다. (SEARCH-01)
    staleTime: 5000,
  })

export const useBookListQuery = (condition: BookListRequest) => {
  const {
    data,
    error,
    isPending,
    isFetching,
    isSuccess,
    isLoadingError,
    isRefetchError,
    isPlaceholderData,
    isFetchedAfterMount,
    refetch,
  } = useQuery({
    ...createBookListOptions(condition),
    // 페이지를 옮기는 동안 총 건수와 페이지 번호를 남긴다. 검색어나 검색 조건이 바뀌면 남기지 않는다. (SEARCH-17)
    placeholderData: (previous, previousQuery) =>
      previousQuery && isSameSearch(previousQuery.queryKey[1], condition)
        ? previous
        : undefined,
  })

  // 다시 불러오다 실패해도 받아 둔 결과를 보여준다. (SEARCH-18-11)
  const isReceived = (isSuccess && !isPlaceholderData) || isRefetchError
  const page = isReceived ? choosePage(condition.page, data) : condition.page
  const isRedirecting = page !== condition.page

  // 이 조건의 요청이 이미 끝났는데 결과가 없으면 실패한 것이다. 다시 시도하는 동안 총 건수를 되살리지 않는다. (SEARCH-18-17)
  const isRetrying = isPlaceholderData && isFetchedAfterMount

  return {
    /** 목록을 불러오는 중이면 보던 페이지의 결과라 총 건수와 마지막 페이지만 쓴다 */
    data: isRetrying ? undefined : data,
    /** 요청한 페이지를 보여줄 수 없으면 대신 보여줄 페이지다 */
    page,
    isReceived,
    /** 이미 본 결과를 다시 불러오는 중일 때도 true다 */
    isSearching: isFetching || isRedirecting,
    /** 총 건수를 모른 채 불러오는 중인지 */
    isCountLoading: isPending || isRetrying,
    /** 이 페이지의 책을 받지 못한 채 불러오는 중인지 */
    isListLoading: isPending || isPlaceholderData || isRedirecting,
    isEmpty: isReceived && !isRedirecting && data.books.length === 0,
    /** 보여줄 결과 없이 실패했는지 */
    isFailed: isLoadingError,
    error,
    retry: () => void refetch(),
  }
}

/** 주소가 그대로면 저절로 다시 요청하지 않으므로, 같은 조건으로 다시 검색할 때 부르는 함수를 준다. */
export const useRefreshBookListQuery = () => {
  const queryClient = useQueryClient()

  return (condition: BookListRequest) => {
    // refetch와 달리 staleTime이 지났을 때만 요청한다. 실패는 useBookListQuery의 상태로 알 수 있다.
    queryClient.query(createBookListOptions(condition)).catch(() => {})
  }
}

export const searchHistoryOptions = queryOptions({
  queryKey: ['searchHistory', GUEST_USER_ID] as const,
  queryFn: () => getSearchHistory(GUEST_USER_ID),
})

/** 최근에 검색한 것부터 준다. 읽지 못하면 기록이 없는 것과 같다. (SEARCH-07) */
export const useSearchHistoryQuery = () => {
  const { data, isSuccess } = useQuery(searchHistoryOptions)
  return { keywords: isSuccess ? data : [] }
}
