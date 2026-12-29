import 'server-only'

/** 상세 검색의 검색 조건 */
export type SearchTarget = 'title' | 'person' | 'publisher'

export type BookListRequest = {
  query: string
  /** 전체 검색에는 없다 */
  target?: SearchTarget
  page: number
}

export type Book = {
  /** 같은 책이면 다시 받아도 같다 (D-17) */
  id: string
  /** 작은 표지의 주소. 없으면 null이다 */
  thumbnail: string | null
  /** 원본 표지의 주소. 알 수 없으면 null이다 (COMMON-14) */
  originalCover: string | null
  title: string
  authors: string[]
  publisher: string
  /** 책 소개 */
  contents: string
  /** 정가 */
  price: number
  /** API가 준 값 그대로라 0 이하이거나 정가 이상일 수 있다 */
  salePrice: number | null
  url: string
}

export type BookListResponse = {
  totalCount: number
  lastPage: number
  books: Book[]
}
