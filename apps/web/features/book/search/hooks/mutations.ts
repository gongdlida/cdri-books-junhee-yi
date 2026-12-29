import { useMutation, useQueryClient } from '@tanstack/react-query'

import { searchHistoryOptions } from '@/features/book/search/hooks/queries'
import { addSearchKeyword, removeSearchKeyword } from '@/features/book/search/service'
import { GUEST_USER_ID } from '@/features/book/shared/constant'

export const useAddSearchKeywordMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (keyword: string) => addSearchKeyword(GUEST_USER_ID, keyword),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: searchHistoryOptions.queryKey }),
  })
}

export const useRemoveSearchKeywordMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (keyword: string) => removeSearchKeyword(GUEST_USER_ID, keyword),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: searchHistoryOptions.queryKey }),
  })
}
