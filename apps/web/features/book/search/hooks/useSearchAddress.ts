import { useSearchParams } from 'next/navigation'

import { createSearchAddress, parseSearchCondition } from '../transform'
import type { SearchCondition } from '../type'

/**
 * 검색 조건을 주소에서 읽고 주소에 쓴다.
 * 서버를 거치지 않는 history를 써서, 인터넷이 끊겨도 화면이 브라우저의 오류 페이지로 바뀌지 않는다.
 */
export const useSearchAddress = () => {
  const searchParams = useSearchParams()

  return {
    condition: parseSearchCondition(searchParams),
    /** 화면이 새 주소로 다시 그려지기 전에도 지금 주소의 검색 조건을 읽는다 */
    readCondition: () =>
      parseSearchCondition(new URLSearchParams(window.location.search)),
    moveTo: (next: SearchCondition) =>
      window.history.pushState(null, '', createSearchAddress(next)),
    /** 방문 기록을 추가하지 않고 주소만 바꾼다 */
    replaceWith: (next: SearchCondition) =>
      window.history.replaceState(null, '', createSearchAddress(next)),
  }
}
