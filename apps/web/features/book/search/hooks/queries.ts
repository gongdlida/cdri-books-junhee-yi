import { queryOptions, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { fetchBookList } from '../service'
import type { SearchCondition } from '../type'

const bookListOptions = ({ query, page }: SearchCondition) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: ({ signal }) => fetchBookList({ query, page }, signal),
  })

export const useBookListQuery = (condition: SearchCondition) => {
  const { data } = useQuery(bookListOptions(condition))
  const [lastLoaded, setLastLoaded] = useState(condition)

  const isSameQuery = lastLoaded.query === condition.query
  const isSamePage = isSameQuery && lastLoaded.page === condition.page

  if (data && !isSamePage) setLastLoaded(condition)

  // 요청하지 않고 구독만 해서, 새 결과가 올 때까지 마지막 결과를 계속 보여준다.
  const { data: lastData } = useQuery({
    ...bookListOptions(lastLoaded),
    enabled: false,
  })

  return {
    data,
    /** 같은 검색어로 마지막에 받은 결과. 총 건수와 마지막 페이지에 쓴다 */
    summary: data ?? (isSameQuery ? lastData : undefined),
    /** 새 결과가 올 때까지 남겨 둘 목록 */
    previousBooks: lastData?.books,
  }
}
