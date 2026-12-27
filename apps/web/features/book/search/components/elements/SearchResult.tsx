import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { useBookListQuery } from '../../hooks/queries'
import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'

interface SearchResultProps {
  condition: BookListRequest
}

export const SearchResult = ({ condition }: SearchResultProps) => {
  const { data, isFetching } = useBookListQuery(condition)
  const hasBooks = data !== undefined && data.books.length > 0

  // TODO: 검색에 실패하면 받은 결과가 없어 `검색 중…`이 남는다. 실패 안내는 #37에서 넣는다.
  return (
    <div>
      <ResultCount totalCount={isFetching ? undefined : data?.totalCount} />
      {hasBooks && <BookList books={data.books} isStale={isFetching} />}
      {data && !hasBooks && !isFetching && <EmptyResult />}
    </div>
  )
}
