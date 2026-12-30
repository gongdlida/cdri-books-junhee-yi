import { GUEST_USER_ID } from '@/features/book/shared/constant'
import type { Favorite } from '@/features/book/shared/service'
import { formatNumber } from '@/features/common/transform'
import type { Book } from '@/server/book/search/book-list/contract'

/** 가격이 없는 책이면 null을 준다. 할인가가 없으면 그 안의 salePrice가 null이다. (COMMON-18, D-02) */
export const getPrices = ({ price, salePrice }: Pick<Book, 'price' | 'salePrice'>) => {
  if (price === null) return null
  const hasSalePrice = salePrice !== null && salePrice > 0 && salePrice < price
  return { price, salePrice: hasSalePrice ? salePrice : null }
}

/** 찜하고 펼칠 수 있는 책인지 확인한다. 정보가 하나도 없거나 앞의 책과 구분할 수 없으면 막는다. (COMMON-18) */
export const isUsable = ({ isDuplicate = false, ...book }: Book) => {
  const { thumbnail, title, authors, publisher, contents, price, url } = book
  const hasInfo =
    authors.length > 0 ||
    [thumbnail, title, publisher, contents, price, url].some((value) => value !== null)
  return hasInfo && !isDuplicate
}

export const formatPrice = (price: number) => `${formatNumber(price)}원`

/** 1보다 작거나 숫자가 아닌 페이지 번호는 1로 본다. (APP-08) */
export const parsePageNumber = (value: string | null) => {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : 1
}

/** 판매 상태는 찜한 뒤에 바뀔 수 있어 저장하지 않는다. (COMMON-19) */
export const createFavorite = (book: Book, favoritedAt: number): Favorite => ({
  userId: GUEST_USER_ID,
  bookKey: book.id,
  book: {
    id: book.id,
    thumbnail: book.thumbnail,
    originalCover: book.originalCover,
    title: book.title,
    authors: book.authors,
    publisher: book.publisher,
    contents: book.contents,
    price: book.price,
    salePrice: book.salePrice,
    url: book.url,
  },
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

/** 찜하거나 해제한 것을 저장하지 못했을 때 토스트에 보여줄 문구 */
export const createSaveFailureMessage = (title: string | null, isAdding: boolean) => {
  if (title === null) return isAdding ? '책을 찜하지 못했어요' : '찜을 해제하지 못했어요'
  return isAdding
    ? `'${title}' 책을 찜하지 못했어요`
    : `'${title}'의 찜을 해제하지 못했어요`
}
