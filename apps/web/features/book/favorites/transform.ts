import { BOOKS_PER_PAGE } from '@/features/book/favorites/constant'
import type { Favorite } from '@/features/book/shared/service'

/** 최근에 찜한 책부터 늘어놓고 한 페이지를 고른다. 마지막 페이지를 넘으면 마지막 페이지를 준다. (D-07, APP-08) */
export const createFavoritePage = (favorites: Favorite[], requestedPage: number) => {
  const lastPage = Math.max(Math.ceil(favorites.length / BOOKS_PER_PAGE), 1)
  const page = Math.min(requestedPage, lastPage)
  const start = (page - 1) * BOOKS_PER_PAGE

  return {
    totalCount: favorites.length,
    lastPage,
    page,
    books: [...favorites]
      .sort((a, b) => b.favoritedAt - a.favoritedAt)
      .slice(start, start + BOOKS_PER_PAGE)
      .map(({ book }) => book),
  }
}
