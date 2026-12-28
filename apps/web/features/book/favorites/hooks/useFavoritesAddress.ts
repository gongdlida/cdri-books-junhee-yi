import { useSearchParams } from 'next/navigation'

import { parsePageNumber } from '@/features/book/shared/transform'

const createAddress = (page: number) => `/favorites?page=${page}`

/** 페이지 번호를 주소에서 읽고 주소에 쓴다. */
export const useFavoritesAddress = () => {
  const pageInAddress = useSearchParams().get('page')

  return {
    requestedPage: parsePageNumber(pageInAddress),
    pageInAddress,
    moveTo: (page: number) => window.history.pushState(null, '', createAddress(page)),
    /** 방문 기록을 추가하지 않고 주소만 바꾼다 */
    replaceWith: (page: number) =>
      window.history.replaceState(null, '', createAddress(page)),
  }
}
