import { Pagination } from '@repo/ui/pagination'
import { useEffect, useRef } from 'react'

import { useBookListQuery } from '../../hooks/queries'
import { choosePage } from '../../transform'
import type { SearchCondition } from '../../type'
import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchError } from './SearchError'

interface SearchResultProps {
  condition: SearchCondition
  pageInAddress: string | null
  onPageChange: (page: number) => void
  /** 주소의 페이지를 보여줄 수 없어 다른 페이지로 바꿀 때 부른다 */
  onPageCorrect: (page: number) => void
}

export const SearchResult = ({
  condition,
  pageInAddress,
  onPageChange,
  onPageCorrect,
}: SearchResultProps) => {
  const topRef = useRef<HTMLDivElement>(null)
  const { data, failure, summary, previousBooks, retry } = useBookListQuery(condition)

  const page = data ? choosePage(condition.page, data) : condition.page
  // 다른 페이지로 바꾸는 중에는 받은 결과를 보여주지 않는다.
  const result = page === condition.page ? data : undefined
  const isAddressWrong =
    data !== undefined && pageInAddress !== null && pageInAddress !== String(page)

  useEffect(() => {
    if (isAddressWrong) onPageCorrect(page)
  }, [isAddressWrong, onPageCorrect, page])

  const handlePageChange = (nextPage: number) => {
    onPageChange(nextPage)
    topRef.current?.scrollIntoView()
  }

  const renderBooks = () => {
    if (result) {
      if (result.books.length === 0) return <EmptyResult />
      return <BookList books={result.books} isStale={false} />
    }
    if (failure) return <SearchError error={failure} onRetry={retry} />
    if (previousBooks?.length) return <BookList books={previousBooks} isStale />
    return null
  }

  return (
    <div ref={topRef}>
      {(!failure || summary) && (
        <ResultCount totalCount={result || failure ? summary?.totalCount : undefined} />
      )}
      {renderBooks()}
      {summary && summary.lastPage > 1 && (
        <Pagination
          page={page}
          lastPage={summary.lastPage}
          onPageChange={handlePageChange}
          className='mt-40'
        />
      )}
    </div>
  )
}
