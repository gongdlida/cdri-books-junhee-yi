import { Suspense } from 'react'

import { SearchContent } from '@/features/book/search/components/elements/SearchContent'

export const BookSearch = () => {
  return (
    <>
      <h1 className='text-title-md-bold text-heading'>도서 검색</h1>
      {/* 검색 조건은 주소를 읽어야 알 수 있어 브라우저에서 그린다. */}
      <Suspense>
        <SearchContent />
      </Suspense>
    </>
  )
}
