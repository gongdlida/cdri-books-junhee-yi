import { queryOptions, useQuery } from '@tanstack/react-query'

import { fetchBookList } from '../service'
import type { SearchCondition } from '../type'

const bookListOptions = ({ query, page }: SearchCondition) =>
  queryOptions({
    queryKey: ['books', { query, page }],
    queryFn: ({ signal }) => fetchBookList({ query, page }, signal),
  })

export const useBookListQuery = (condition: SearchCondition) =>
  useQuery(bookListOptions(condition))
