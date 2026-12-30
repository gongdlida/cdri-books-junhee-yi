import { useQuery } from '@tanstack/react-query'

import { createFavoritePage } from '@/features/book/favorites/transform'
import type { FavoritesCondition } from '@/features/book/favorites/type'
import { favoritesOptions } from '@/features/book/shared/hooks/queries'

export const useFavoritePageQuery = (condition: FavoritesCondition) => {
  // 페이지를 고르는 일을 select에 넣으면 페이지를 옮길 때마다 목록을 두 번 그린다.
  const {
    data: favorites,
    isPending,
    isSuccess,
    isError,
    refetch,
  } = useQuery(favoritesOptions)
  // 찜을 읽지 못한 채 누른 하트도 저장하지 못하면 빈 목록이 남는다. 이때는 찜한 책이 없는 것이 아니다. (FAV-01-4)
  const isFailed = isError && !favorites?.length

  return {
    /** 읽기 전이거나 읽지 못하면 없다 */
    favoritePage:
      favorites && !isFailed ? createFavoritePage(favorites, condition) : undefined,
    isPending,
    /** 찜한 책이 한 권도 없다. 검색한 책이 없는 것과 다르다 */
    isEmpty: isSuccess && favorites.length === 0,
    isFailed,
    retry: () => void refetch(),
  }
}
