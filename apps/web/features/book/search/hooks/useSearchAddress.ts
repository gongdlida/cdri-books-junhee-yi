import { useSearchParams } from 'next/navigation'

import { createSearchAddress, parsePage } from '../transform'
import type { SearchCondition } from '../type'

/**
 * 검색 조건을 주소에서 읽고 주소에 쓴다.
 * 서버를 거치지 않는 history를 써서, 인터넷이 끊겨도 화면이 브라우저의 오류 페이지로 바뀌지 않는다.
 */
export const useSearchAddress = () => {
  const searchParams = useSearchParams()
  const condition: SearchCondition = {
    query: searchParams.get('query')?.trim() ?? '',
    page: parsePage(searchParams.get('page')),
  }

  return {
    condition,
    moveTo: (next: SearchCondition) =>
      window.history.pushState(null, '', createSearchAddress(next)),
  }
}
