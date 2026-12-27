import { useBookListQuery } from '../../hooks/queries'
import type { SearchCondition } from '../../type'
import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'

interface SearchResultProps {
  condition: SearchCondition
}

export const SearchResult = ({ condition }: SearchResultProps) => {
  const { data } = useBookListQuery(condition)

  return (
    <div>
      <ResultCount totalCount={data?.totalCount} />
      {data?.books.length === 0 && <EmptyResult />}
      {data && data.books.length > 0 && <BookList books={data.books} isStale={false} />}
    </div>
  )
}
