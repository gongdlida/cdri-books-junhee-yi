'use client'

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
  const { requestedPage, pageInAddress, moveTo, replaceWith } = useFavoritesAddress()
  const { favoritePage, isEmpty, isFailed, retry } = useFavoritePageQuery(requestedPage)
  // 건수만 따로 꺼내야 페이지를 옮길 때 건수 자리를 다시 그리지 않는다.
  const totalCount = favoritePage?.totalCount

  usePageCorrection({
    pageInAddress,
    shownPage: favoritePage?.page,
    onPageCorrect: replaceWith,
  })

  return (
    <>
      <BookCount label={LIST_LABEL} isHidden={isFailed} totalCount={totalCount} />
      {isFailed && (
        <FailureNotice message='찜한 책을 불러오지 못했어요' onRetry={retry} />
      )}
      {isEmpty && <EmptyBooks message='찜한 책이 없습니다.' />}
      {favoritePage && !isEmpty && (
        <>
          {/* 페이지가 바뀌면 같은 책이 있어도 모두 접는다. (D-23) */}
          <BookList
            key={favoritePage.page}
            label={LIST_LABEL}
            books={favoritePage.books}
          />
          <BookPagination
            page={favoritePage.page}
            lastPage={favoritePage.lastPage}
            onPageChange={moveTo}
          />
        </>
      )}
    </>
  )
}
