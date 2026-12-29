import { FAVORITED_AT_INDEX, FAVORITES_STORE } from '@/database/favorites/schema'
import type { Favorite } from '@/database/favorites/schema'
import { createUserRange } from '@/database/shared/createUserRange'
import { openDatabase } from '@/database/shared/openDatabase'

/** 한 사용자의 찜 전체를 먼저 찜한 것부터 준다. */
export const getFavorites = async (userId: string) => {
  const database = await openDatabase()
  return database.getAllFromIndex(
    FAVORITES_STORE,
    FAVORITED_AT_INDEX,
    createUserRange(userId),
  )
}

export const addFavorite = async (favorite: Favorite) => {
  const database = await openDatabase()
  await database.put(FAVORITES_STORE, favorite)
}

export const removeFavorite = async (userId: string, bookKey: string) => {
  const database = await openDatabase()
  await database.delete(FAVORITES_STORE, [userId, bookKey])
}
