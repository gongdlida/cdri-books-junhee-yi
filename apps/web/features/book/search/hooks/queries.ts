import {
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { fetchBookList } from '@/features/book/search/service'
import { choosePage } from '@/features/book/search/transform'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

const createBookListOptions = ({ query, page }: BookListRequest) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: async ({ signal }) => ({
      ...(await fetchBookList({ query, page }, signal)),
      // 직전 결과가 지금 검색어의 결과인지 알 수 있게 함께 둔다.
      query,
    }),
    // 받은 지 5초가 지나지 않은 결과는 다시 요청하지 않는다. (SEARCH-01)
    staleTime: 5000,
  })

export const useBookListQuery = (condition: BookListRequest) => {
  const {
    data,
    error,
    isFetching,
    isSuccess,
    isLoadingError,
    isRefetchError,
    isPlaceholderData,
    isFetchedAfterMount,
    refetch,
  } = useQuery({
    ...createBookListOptions(condition),
    placeholderData: keepPreviousData,
  })

  // 다시 불러오다 실패해도 받아 둔 결과를 보여준다. (SEARCH-18-11)
  const isReceived = (isSuccess && !isPlaceholderData) || isRefetchError
  const page = isReceived ? choosePage(condition.page, data) : condition.page
  const isRedirecting = page !== condition.page
  const isSearching = isFetching || isRedirecting

  // 이 조건의 요청이 이미 끝났는데 결과가 없으면 실패한 것이다. 다시 시도하는 동안 직전 결과를 되살리지 않는다. (SEARCH-18-17)
  const isRetrying = isPlaceholderData && isFetchedAfterMount
  const shownData = isRetrying ? undefined : data
  const isCountKnown = shownData?.query === condition.query

  return {
    /** 새 결과가 올 때까지는 직전 결과다 */
    data: shownData,
    /** 총 건수와 마지막 페이지를 알려주는 결과. 이전 검색어의 결과는 넘기지 않는다 */
    summary: isCountKnown ? shownData : undefined,
    /** 요청한 페이지를 보여줄 수 없으면 대신 보여줄 페이지다 */
    page,
    isReceived,
    isSearching,
    /** 현재 검색어의 총 건수를 불러오는 중인지. 페이지를 옮기는 동안에는 이미 알고 있어 false다 */
    isCountLoading: isSearching && !isCountKnown,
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
