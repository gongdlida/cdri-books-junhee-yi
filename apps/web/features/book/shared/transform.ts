import { formatNumber } from '@/features/common/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import { GUEST_USER_ID } from './constant'
import type { Favorite } from './service'

/** 할인가가 없는 책이면 null이다. (D-02) */
export const getSalePrice = ({ price, salePrice }: Pick<Book, 'price' | 'salePrice'>) =>
  salePrice !== null && salePrice > 0 && salePrice < price ? salePrice : null

export const formatPrice = (price: number) => `${formatNumber(price)}원`

export const createFavorite = (book: Book, favoritedAt: number): Favorite => ({
  userId: GUEST_USER_ID,
  bookKey: book.id,
  book,
  favoritedAt,
})

/** 목록에서 그 책의 찜만 바꾼다. 찜이 null이면 뺀다. */
export const replaceFavorite = (
  favorites: Favorite[],
  bookKey: string,
  favorite: Favorite | null,
) => {
  const others = favorites.filter((other) => other.bookKey !== bookKey)
  return favorite ? [...others, favorite] : others
}
