import { useBookListQuery } from '@/features/book/search/hooks/queries'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'

interface SearchResultProps {
  condition: BookListRequest
}

export const SearchResult = ({ condition }: SearchResultProps) => {
  const { data, isFetching } = useBookListQuery(condition)
  const hasBooks = data !== undefined && data.books.length > 0

  // TODO: 검색에 실패하면 건수와 목록 없이 비어 있다. 실패 안내와 다시 시도는 #37에서 넣는다.
  return (
    <div>
      <ResultCount isSearching={isFetching} totalCount={data?.totalCount} />
      {hasBooks && <BookList books={data.books} isStale={isFetching} />}
      {data && !hasBooks && !isFetching && <EmptyResult />}
    </div>
  )
}
