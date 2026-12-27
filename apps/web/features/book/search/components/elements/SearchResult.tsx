import { Pagination } from '@repo/ui/pagination'
import { useEffect } from 'react'

import { useBookListQuery } from '@/features/book/search/hooks/queries'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

import { BookList } from './BookList'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'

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
  const { data, summary, page, isReceived, isSearching } = useBookListQuery(condition)
  const hasBooks = data !== undefined && data.books.length > 0
  // 건수만 따로 꺼내야 페이지를 옮길 때 건수 자리를 다시 그리지 않는다.
  const totalCount = summary?.totalCount
  const isCountShown = totalCount !== undefined || isSearching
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

  // TODO: 검색에 실패하면 건수와 목록 없이 비어 있다. 실패 안내와 다시 시도는 #37에서 넣는다.
  return (
    <div>
      {isCountShown && <ResultCount totalCount={totalCount} />}
      {/* 건수를 그대로 두는 동안에도 검색 중임을 화면 낭독기에 알린다. (SEARCH-17) */}
      <p role='status' className='sr-only'>
        {isSearching && summary && '검색 중…'}
      </p>
      {hasBooks && <BookList books={data.books} isStale={isSearching} />}
      {summary && !hasBooks && <EmptyResult />}
      {summary && hasBooks && summary.lastPage > 1 && (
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
