import { createUserRange } from '@/database/shared/createUserRange'
import { openDatabase } from '@/database/shared/openDatabase'

/** 찜한 시점의 책 정보 (FAV-02) */
type FavoriteBook = {
  id: string
  thumbnail: string
  /** 원본 그림의 주소를 알 수 없으면 null이다 */
  originalCover: string | null
  title: string
  authors: string[]
  contents: string
  price: number
  salePrice: number | null
  url: string
}

export type Favorite = {
  userId: string
  /** 책의 id (D-17) */
  bookKey: string
  book: FavoriteBook
  favoritedAt: number
}

/** 한 사용자의 찜 전체를 먼저 찜한 것부터 준다. */
export const getFavorites = async (userId: string) => {
  const database = await openDatabase()
  return database.getAllFromIndex('favorites', 'favoritedAt', createUserRange(userId))
}

export const addFavorite = async (favorite: Favorite) => {
  const database = await openDatabase()
  await database.put('favorites', favorite)
}

export const removeFavorite = async (userId: string, bookKey: string) => {
  const database = await openDatabase()
  await database.delete('favorites', [userId, bookKey])
}
