import { Suspense } from 'react'

import { FavoriteContent } from '@/features/book/favorites/components/elements/FavoriteContent'

export const FavoriteBooks = () => {
  return (
    <>
      <h1 className='text-title-md-bold text-heading'>내가 찜한 책</h1>
      {/* 페이지 번호는 주소를 읽어야 알 수 있어 브라우저에서 그린다. */}
      <Suspense>
        <FavoriteContent />
      </Suspense>
    </>
  )
}
