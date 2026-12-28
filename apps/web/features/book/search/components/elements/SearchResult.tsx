import { Pagination } from '@repo/ui/pagination'
import { useEffect } from 'react'

import { useBookListQuery } from '@/features/book/search/hooks/queries'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { BookList } from './BookList'
import { BookListSkeleton } from './BookListSkeleton'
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
    page,
    isReceived,
    isSearching,
    isCountLoading,
    isListLoading,
    isEmpty,
    isFailed,
    error,
    retry,
  } = useBookListQuery(condition)
  const hasBooks = !isListLoading && data !== undefined && data.books.length > 0
  // 건수만 따로 꺼내야 페이지를 옮길 때 건수 자리를 다시 그리지 않는다.
  const totalCount = data?.totalCount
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
        isFailed={isFailed}
        totalCount={totalCount}
      />
      {/* 건수를 그대로 두는 동안에는 화면 낭독기에만 알린다. (SEARCH-17) */}
      <p role='status' className='sr-only'>
        {isSearching && !isCountLoading && '검색 중…'}
      </p>
      {isFailed && <SearchError error={error} onRetry={retry} />}
      {isListLoading && <BookListSkeleton />}
      {/* 검색어나 검색 조건, 페이지가 바뀌면 같은 책이 있어도 모두 접는다. (COMMON-05, SEARCH-03) */}
      {hasBooks && (
        <BookList
          key={`${condition.target} ${page} ${condition.query}`}
          books={data.books}
        />
      )}
      {isEmpty && <EmptyResult />}
      {data && !isEmpty && data.lastPage > 1 && (
        <Pagination
          page={page}
          lastPage={data.lastPage}
          onPageChange={handlePageChange}
          className='mt-40'
        />
      )}
    </div>
  )
}
