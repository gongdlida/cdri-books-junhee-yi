import { BookListSkeleton } from '@/features/book/search/components/elements/BookListSkeleton'
import { SearchError } from '@/features/book/search/components/elements/SearchError'
import { SearchLabel } from '@/features/book/search/components/elements/SearchLabel'
import { EMPTY_MESSAGE, RESULT_LABEL } from '@/features/book/search/constant'
import { useBookListQuery } from '@/features/book/search/hooks/queries'
import { BookCount } from '@/features/book/shared/components/elements/BookCount'
import { BookList } from '@/features/book/shared/components/elements/BookList'
import { BookPagination } from '@/features/book/shared/components/elements/BookPagination'
import { EmptyBooks } from '@/features/book/shared/components/elements/EmptyBooks'
import { usePageCorrection } from '@/features/book/shared/hooks/usePageCorrection'
import type { BookListRequest } from '@/server/book/search/book-list/contract'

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

  usePageCorrection({
    pageInAddress,
    shownPage: isReceived ? page : undefined,
    onPageCorrect,
  })

  // 감싸는 요소를 두면 안의 빈 화면과 안내가 본문의 남은 영역을 채우지 못한다. (APP-09)
  return (
    <>
      <BookCount
        label={<SearchLabel query={condition.query} target={condition.target} />}
        loadingText={isCountLoading ? '검색 중…' : undefined}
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
          label={RESULT_LABEL}
          books={data.books}
        />
      )}
      {isEmpty && <EmptyBooks message={EMPTY_MESSAGE} />}
      {data && !isEmpty && (
        <BookPagination
          page={page}
          lastPage={data.lastPage}
          onPageChange={onPageChange}
        />
      )}
    </>
  )
}
