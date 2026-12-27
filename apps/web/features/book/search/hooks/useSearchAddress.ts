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
    pageInAddress: searchParams.get('page'),
    moveTo: (next: SearchCondition) =>
      window.history.pushState(null, '', createSearchAddress(next)),
    /** 방문 기록을 추가하지 않아, 뒤로 가기를 눌러도 잘못된 주소로 돌아가지 않는다 */
    correctTo: (next: SearchCondition) =>
      window.history.replaceState(null, '', createSearchAddress(next)),
  }
}
