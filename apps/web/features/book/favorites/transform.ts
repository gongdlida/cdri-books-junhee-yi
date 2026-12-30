import { BOOKS_PER_PAGE } from '@/features/book/favorites/constant'
import type { Favorite } from '@/features/book/shared/service'

export type FavoritesCondition = {
  /** 찜한 책 전체를 보여주면 비어 있다 */
  query: string
  page: number
}

export const createFavoritesAddress = ({ query, page }: FavoritesCondition) =>
  `/favorites?${new URLSearchParams({ ...(query && { query }), page: String(page) })}`

/** 제목, 저자, 출판사 중 하나에 검색어가 들어 있는 책을 고른다. 빈 검색어면 모두 고른다. (FAV-08) */
const searchFavorites = (favorites: Favorite[], query: string) => {
  const keyword = query.toLowerCase()
  return favorites.filter(({ book: { title, authors, publisher } }) =>
    [title ?? '', ...authors, publisher ?? ''].some((text) =>
      text.toLowerCase().includes(keyword),
    ),
  )
}

/** 검색한 책을 최근에 찜한 순서로 늘어놓고 한 페이지를 고른다. 마지막 페이지를 넘으면 마지막 페이지를 준다. (D-07, APP-08) */
export const createFavoritePage = (
  favorites: Favorite[],
  { query, page: requestedPage }: FavoritesCondition,
) => {
  const found = searchFavorites(favorites, query)
  const lastPage = Math.max(Math.ceil(found.length / BOOKS_PER_PAGE), 1)
  const page = Math.min(requestedPage, lastPage)
  const start = (page - 1) * BOOKS_PER_PAGE

  return {
    totalCount: found.length,
    lastPage,
    page,
    books: found
      .sort((a, b) => b.favoritedAt - a.favoritedAt)
      .slice(start, start + BOOKS_PER_PAGE)
      .map(({ book }) => book),
  }
}
