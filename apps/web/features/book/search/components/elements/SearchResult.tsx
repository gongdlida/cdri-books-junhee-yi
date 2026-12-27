import { Pagination } from '@repo/ui/pagination'
import { useEffect } from 'react'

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
  const {
    data,
    summary,
    page,
    isReceived,
    isSearching,
    isCountLoading,
    isCountFailed,
    isFailed,
    error,
    retry,
  } = useBookListQuery(condition)
  const hasBooks = data !== undefined && data.books.length > 0
  const isEmpty = data !== undefined && data.books.length === 0
  const isListMissing = !hasBooks && !isEmpty
  // 건수만 따로 꺼내야 페이지를 옮길 때 건수 자리를 다시 그리지 않는다.
  const totalCount = summary?.totalCount
  const isAddressWrong =
    isReceived && pageInAddress !== null && pageInAddress !== String(page)

  useEffect(() => {
    if (isAddressWrong) onPageCorrect(page)
  }, [isAddressWrong, onPageCorrect, page])

  const handlePageChange = (nextPage: number) => {
    // 현재 페이지를 다시 눌러도 방문 기록을 늘리지 않는다.
    if (nextPage !== page) onPageChange(nextPage)
    const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: isMotionReduced ? 'instant' : 'smooth' })
  }

  return (
    <div>
      <ResultCount
        isLoading={isCountLoading}
        isFailed={isCountFailed}
        totalCount={totalCount}
      />
      {/* 건수를 그대로 두는 동안에는 화면 낭독기에만 알린다. 실패해서 목록이 없으면 그 자리에 보여준다. (SEARCH-17) */}
      <p
        role='status'
        className={
          isSearching && summary && isListMissing
            ? 'py-80 text-center text-body-md-regular text-secondary'
            : 'sr-only'
        }
      >
        {isSearching && summary && '검색 중…'}
      </p>
      {isFailed && <SearchError error={error} onRetry={retry} />}
      {hasBooks && <BookList books={data.books} isStale={isSearching} />}
      {summary && isEmpty && <EmptyResult />}
      {summary && !isEmpty && summary.lastPage > 1 && (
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
