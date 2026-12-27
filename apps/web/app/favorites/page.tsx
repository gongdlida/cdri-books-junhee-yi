import type { Metadata } from 'next'

import { FavoriteBooks } from '@/features/book/favorites/components'

export const metadata: Metadata = {
  title: '내가 찜한 책 | CERTICOS BOOKS',
}

const FavoriteBooksPage = () => {
  return <FavoriteBooks />
}

export default FavoriteBooksPage
