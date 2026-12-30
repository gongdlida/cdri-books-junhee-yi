export const PATHS = {
  search: '/',
  favorites: '/favorites',
} as const

export const MENUS = [
  { href: PATHS.search, label: '도서 검색' },
  { href: PATHS.favorites, label: '내가 찜한 책' },
] as const
