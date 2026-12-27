import { queryOptions, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { fetchBookList } from '../service'
import type { SearchCondition } from '../type'

const bookListOptions = ({ query, page }: SearchCondition) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: ({ signal }) => fetchBookList({ query, page }, signal),
  })

interface LastLoaded {
  condition: SearchCondition
  /** 그 결과의 목록이 아직 화면에 있는지. 오류로 바뀐 뒤에는 되살리지 않는다 */
  isOnScreen: boolean
}

export const useBookListQuery = (condition: SearchCondition) => {
  const { data, error, refetch } = useQuery(bookListOptions(condition))
  const [lastLoaded, setLastLoaded] = useState<LastLoaded>({
    condition,
    isOnScreen: true,
  })

  const isSameQuery = lastLoaded.condition.query === condition.query
  const isSamePage = isSameQuery && lastLoaded.condition.page === condition.page
  const hasFailed = !data && error !== null

  if (data && !(isSamePage && lastLoaded.isOnScreen)) {
    setLastLoaded({ condition, isOnScreen: true })
  }
  if (hasFailed && lastLoaded.isOnScreen) {
    setLastLoaded({ ...lastLoaded, isOnScreen: false })
  }

  // 요청하지 않고 구독만 해서, 옮긴 페이지가 실패해도 총 건수와 페이지 번호를 계속 보여준다.
  const { data: lastData } = useQuery({
    ...bookListOptions(lastLoaded.condition),
    enabled: false,
  })

  return {
    data,
    failure: hasFailed ? error : null,
    /** 같은 검색어로 마지막에 받은 결과. 총 건수와 마지막 페이지에 쓴다 */
    summary: data ?? (isSameQuery ? lastData : undefined),
    /** 새 결과가 올 때까지 남겨 둘 목록 */
    previousBooks: lastLoaded.isOnScreen ? lastData?.books : undefined,
    retry: () => void refetch(),
  }
}
