import { queryOptions, useQuery } from '@tanstack/react-query'

import { GUEST_USER_ID } from '@/features/book/shared/constant'
import { getFavorites } from '@/features/book/shared/service'

export const favoritesOptions = queryOptions({
  queryKey: ['favorites', GUEST_USER_ID] as const,
  queryFn: () => getFavorites(GUEST_USER_ID),
})

/** 그 책의 찜 여부만 구독해, 다른 책을 찜해도 다시 그리지 않는다. */
export const useIsFavoriteQuery = (bookKey: string) => {
  const { data, isPending } = useQuery({
    ...favoritesOptions,
    select: (favorites) => favorites.some((favorite) => favorite.bookKey === bookKey),
  })
  // 읽지 못하면 찜하지 않은 것으로 보여준다. (COMMON-12)
  return { isFavorite: data ?? false, isPending }
}
