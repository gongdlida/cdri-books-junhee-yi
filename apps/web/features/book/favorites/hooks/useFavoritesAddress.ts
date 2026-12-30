import { useSearchParams } from 'next/navigation'

import { createFavoritesAddress } from '@/features/book/favorites/transform'
import type { FavoritesCondition } from '@/features/book/favorites/transform'
import { parsePageNumber } from '@/features/book/shared/transform'

/** 검색어와 페이지 번호를 주소에서 읽고 주소에 쓴다. */
export const useFavoritesAddress = () => {
  const searchParams = useSearchParams()
  const pageInAddress = searchParams.get('page')

  return {
    query: searchParams.get('query')?.trim() ?? '',
    requestedPage: parsePageNumber(pageInAddress),
    pageInAddress,
    moveTo: (next: FavoritesCondition) =>
      window.history.pushState(null, '', createFavoritesAddress(next)),
    /** 방문 기록을 추가하지 않고 주소만 바꾼다 */
    replaceWith: (next: FavoritesCondition) =>
      window.history.replaceState(null, '', createFavoritesAddress(next)),
  }
}
