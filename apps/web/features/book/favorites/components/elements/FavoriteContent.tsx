'use client'

import { FavoriteSearchBar } from '@/features/book/favorites/components/elements/FavoriteSearchBar'
import { LIST_LABEL } from '@/features/book/favorites/constant'
import { useFavoritePageQuery } from '@/features/book/favorites/hooks/queries'
import { useFavoritesAddress } from '@/features/book/favorites/hooks/useFavoritesAddress'
import { BookCount } from '@/features/book/shared/components/elements/BookCount'
import { BookList } from '@/features/book/shared/components/elements/BookList'
import { BookPagination } from '@/features/book/shared/components/elements/BookPagination'
import { EmptyBooks } from '@/features/book/shared/components/elements/EmptyBooks'
import { FailureNotice } from '@/features/book/shared/components/elements/FailureNotice'
import { usePageCorrection } from '@/features/book/shared/hooks/usePageCorrection'

export const FavoriteContent = () => {
  const { query, requestedPage, pageInAddress, moveTo, replaceWith } =
    useFavoritesAddress()
  const { favoritePage, isPending, isEmpty, isFailed, retry } = useFavoritePageQuery({
    query,
    page: requestedPage,
  })
  // 건수만 따로 꺼내야 페이지를 옮길 때 건수 자리를 다시 그리지 않는다.
  const totalCount = favoritePage?.totalCount

  usePageCorrection({
    pageInAddress,
    shownPage: favoritePage?.page,
    onPageCorrect: (page) => replaceWith({ query, page }),
  })

  const handleSearch = (nextQuery: string) => {
    // 같은 검색어로 다시 검색하면 방문 기록을 늘리지 않는다. (FAV-08)
    const move = nextQuery === query ? replaceWith : moveTo
    move({ query: nextQuery, page: 1 })
  }

  return (
    <>
      {favoritePage && !isEmpty && (
        <FavoriteSearchBar query={query} onSearch={handleSearch} />
      )}
      {/* 찜 목록을 읽은 뒤에 검색창과 함께 보여준다. 먼저 보여주면 검색창이 나타날 때 아래로 밀린다. (D-31) */}
      <BookCount
        label={LIST_LABEL}
        isHidden={isPending || isFailed}
        totalCount={totalCount}
      />
      {isFailed && (
        <FailureNotice message='찜한 책을 불러오지 못했어요' onRetry={retry} />
      )}
      {totalCount === 0 && (
        <EmptyBooks
          message={isEmpty ? '찜한 책이 없습니다.' : '검색된 결과가 없습니다.'}
        />
      )}
      {favoritePage && favoritePage.totalCount > 0 && (
        <>
          {/* 검색어나 페이지가 바뀌면 같은 책이 있어도 모두 접는다. (D-23) */}
          <BookList
            key={`${favoritePage.page} ${query}`}
            label={LIST_LABEL}
            books={favoritePage.books}
          />
          <BookPagination
            page={favoritePage.page}
            lastPage={favoritePage.lastPage}
            onPageChange={(page) => moveTo({ query, page })}
          />
        </>
      )}
    </>
  )
}
