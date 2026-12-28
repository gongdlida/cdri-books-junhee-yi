import { formatNumber } from '@/features/common/transform'
import type { Book } from '@/server/book/search/book-list/contract'

/** 할인가가 없는 책이면 null이다. (D-02) */
export const getSalePrice = ({ price, salePrice }: Pick<Book, 'price' | 'salePrice'>) =>
  salePrice !== null && salePrice > 0 && salePrice < price ? salePrice : null

export const formatPrice = (price: number) => `${formatNumber(price)}원`
