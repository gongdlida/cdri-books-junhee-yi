export const FAVORITES_STORE = 'favorites'
export const FAVORITED_AT_INDEX = 'favoritedAt'

/** 찜한 시점의 책 정보 (FAV-02). 없는 값은 null이나 빈 배열로 저장한다 (COMMON-18) */
type FavoriteBook = {
  id: string
  thumbnail: string | null
  /** 원본 그림의 주소를 알 수 없으면 null이다 */
  originalCover: string | null
  title: string | null
  authors: string[]
  publisher: string | null
  contents: string | null
  price: number | null
  salePrice: number | null
  url: string | null
}

export type Favorite = {
  userId: string
  /** 책의 id (D-17) */
  bookKey: string
  book: FavoriteBook
  favoritedAt: number
}

export type FavoritesSchema = {
  [FAVORITES_STORE]: {
    key: [userId: string, bookKey: string]
    value: Favorite
    indexes: { [FAVORITED_AT_INDEX]: [userId: string, favoritedAt: number] }
  }
}
