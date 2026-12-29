import { showToast } from '@repo/ui/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { GUEST_USER_ID, RETRY_FAILURE_MESSAGE } from '@/features/book/shared/constant'
import { favoritesOptions } from '@/features/book/shared/hooks/queries'
import { addFavorite, removeFavorite } from '@/features/book/shared/service'
import type { Favorite } from '@/features/book/shared/service'
import {
  createSaveFailureMessage,
  replaceFavorite,
} from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

interface SaveFavoriteVariables {
  /** 찜하면 저장할 찜, 해제하면 null */
  favorite: Favorite | null
  /** 토스트의 `다시 시도`로 저장하는지 */
  isRetry?: boolean
}

/** 한 책의 찜을 저장한다. 저장하지 못하면 되돌리고 토스트로 알린다. */
export const useSaveFavoriteMutation = ({ id: bookKey, title }: Book) => {
  const queryClient = useQueryClient()
  const { queryKey } = favoritesOptions
  const mutationKey = [...queryKey, bookKey]

  const mutation = useMutation({
    mutationKey,
    // 같은 책은 누른 순서대로 저장한다. (COMMON-10)
    scope: { id: mutationKey.join() },
    mutationFn: ({ favorite }: SaveFavoriteVariables) =>
      favorite ? addFavorite(favorite) : removeFavorite(GUEST_USER_ID, bookKey),
    onMutate: async ({ favorite }) => {
      await queryClient.cancelQueries({ queryKey })
      const favorites = queryClient.getQueryData(queryKey) ?? []
      queryClient.setQueryData(queryKey, replaceFavorite(favorites, bookKey, favorite))
      return favorites.find((previous) => previous.bookKey === bookKey) ?? null
    },
    onError: (_error, { favorite, isRetry }, previous = null) => {
      // 같은 책을 또 눌렀으면 뒤에 누른 상태를 덮어쓰지 않는다. (COMMON-10)
      if (queryClient.isMutating({ mutationKey }) > 1) return
      // 오류 화면의 `다시 시도`가 캐시를 지웠으면 되돌릴 목록이 없다.
      queryClient.setQueryData(
        queryKey,
        (favorites) => favorites && replaceFavorite(favorites, bookKey, previous),
      )
      showToast(
        isRetry
          ? { message: RETRY_FAILURE_MESSAGE }
          : {
              message: createSaveFailureMessage(title, favorite !== null),
              action: {
                label: '다시 시도',
                onClick: () => mutation.mutate({ favorite, isRetry: true }),
              },
            },
      )
    },
    onSettled: () => {
      // 저장하는 중인 다른 찜이 있을 때 다시 읽으면 그 찜이 잠깐 되돌아간다. 마지막 것이 끝난 뒤에 읽는다.
      if (queryClient.isMutating({ mutationKey: queryKey }) > 1) return
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  return mutation
}
