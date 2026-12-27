import {
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { fetchBookList } from '@/features/book/search/service'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

const createBookListOptions = ({ query, page }: BookListRequest) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: ({ signal }) => fetchBookList({ query, page }, signal),
    // 받은 지 5초가 지나지 않은 결과는 다시 요청하지 않는다. (SEARCH-01)
    staleTime: 5000,
  })

export const useBookListQuery = (condition: BookListRequest) =>
  useQuery({
    ...createBookListOptions(condition),
    placeholderData: keepPreviousData,
  })

/** 주소가 그대로면 저절로 다시 요청하지 않으므로, 같은 조건으로 다시 검색할 때 부르는 함수를 준다. */
export const useRefreshBookListQuery = () => {
  const queryClient = useQueryClient()

  return (condition: BookListRequest) => {
    // refetch와 달리 staleTime이 지났을 때만 요청한다. 실패는 useBookListQuery의 상태로 알 수 있다.
    queryClient.query(createBookListOptions(condition)).catch(() => {})
  }
}
