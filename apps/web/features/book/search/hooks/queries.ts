import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { fetchBookList } from '@/features/book/search/service'
import { choosePage } from '@/features/book/search/transform'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

const createBookListOptions = ({ query, page }: BookListRequest) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: ({ signal }) => fetchBookList({ query, page }, signal),
    // 받은 지 5초가 지나지 않은 결과는 다시 요청하지 않는다. (SEARCH-01)
    staleTime: 5000,
  })

export const useBookListQuery = (condition: BookListRequest) => {
  const [lastShown, setLastShown] = useState<BookListRequest>()

  // keepPreviousData는 책이 없는 페이지도 직전 결과로 남긴다. 화면에 보여준 결과만 남기려고 따로 구독한다.
  const { data: lastShownData } = useQuery({
    ...createBookListOptions(lastShown ?? condition),
    enabled: false,
  })
  const keptData = lastShown ? lastShownData : undefined
  const { data, isFetching, isSuccess, isRefetchError, isPlaceholderData } = useQuery({
    ...createBookListOptions(condition),
    placeholderData: keptData,
  })

  // 다시 불러오다 실패해도 받아 둔 결과를 보여준다.
  const isReceived = (isSuccess && !isPlaceholderData) || isRefetchError
  const page = isReceived ? choosePage(condition.page, data) : condition.page
  const isRedirecting = page !== condition.page
  const isNewQuery = lastShown?.query !== condition.query
  const isNewPage = isNewQuery || lastShown?.page !== condition.page

  if (isReceived && !isRedirecting && isNewPage) {
    setLastShown(condition)
  }

  const shownData = isRedirecting ? keptData : data

  return {
    /** 새 결과가 올 때까지는 마지막으로 보여준 결과다 */
    data: shownData,
    /** 총 건수와 마지막 페이지를 알려주는 결과. 이전 검색어의 결과는 넘기지 않는다 */
    summary: isNewQuery ? undefined : shownData,
    /** 요청한 페이지를 보여줄 수 없으면 대신 보여줄 페이지다 */
    page,
    isReceived,
    isSearching: isFetching || isRedirecting,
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
