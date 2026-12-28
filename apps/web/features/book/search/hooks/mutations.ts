import { useMutation, useQueryClient } from '@tanstack/react-query'

import { GUEST_USER_ID } from '@/features/book/search/constant'
import { addSearchKeyword, removeSearchKeyword } from '@/features/book/search/service'

import { searchHistoryOptions } from './queries'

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
