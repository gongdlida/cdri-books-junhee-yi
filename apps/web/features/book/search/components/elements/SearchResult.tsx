import { Pagination } from '@repo/ui/pagination'
import { useEffect, useRef } from 'react'

import { useBookListQuery } from '@/features/book/search/hooks/queries'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchError } from './SearchError'

interface SearchResultProps {
  condition: BookListRequest
  pageInAddress: string | null
  onPageChange: (page: number) => void
  /** 주소의 페이지 번호를 보여준 페이지로 바로잡을 때 부른다 */
  onPageCorrect: (page: number) => void
}

export const SearchResult = ({
  condition,
  pageInAddress,
  onPageChange,
  onPageCorrect,
}: SearchResultProps) => {
  const topRef = useRef<HTMLDivElement>(null)
  const { data, summary, page, isReceived, isSearching, isFailed, error, retry } =
    useBookListQuery(condition)
  const hasBooks = data !== undefined && data.books.length > 0
  const isEmpty = data !== undefined && data.books.length === 0
  const isAddressWrong =
    isReceived && pageInAddress !== null && pageInAddress !== String(page)

  useEffect(() => {
    if (isAddressWrong) onPageCorrect(page)
  }, [isAddressWrong, onPageCorrect, page])

  const handlePageChange = (nextPage: number) => {
    // 현재 페이지를 다시 눌러도 방문 기록을 늘리지 않는다.
    if (nextPage !== page) onPageChange(nextPage)
    topRef.current?.scrollIntoView()
  }

  return (
    <div ref={topRef}>
      {(!isFailed || summary) && (
        <ResultCount isSearching={isSearching} totalCount={summary?.totalCount} />
      )}
      {isFailed && <SearchError error={error} onRetry={retry} />}
      {hasBooks && <BookList books={data.books} isStale={isSearching} />}
      {isEmpty && !isSearching && <EmptyResult />}
      {summary && summary.lastPage > 1 && !isEmpty && (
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
