import 'server-only'

/** 상세 검색의 검색 조건 */
export type SearchTarget = 'title' | 'person' | 'publisher'

export type BookListRequest = {
  query: string
  /** 전체 검색에는 없다 */
  target?: SearchTarget
  page: number
}

/** 없는 값은 null이나 빈 배열로 준다. 기준은 기능정의서의 `값이 없는 책`이다 (COMMON-18) */
export type Book = {
  /** 같은 책이면 다시 받아도 같다 (D-17) */
  id: string
  /** 작은 표지의 주소. 없으면 null이다 */
  thumbnail: string | null
  /** 원본 표지의 주소. 알 수 없으면 null이다 (COMMON-14) */
  originalCover: string | null
  /** 없으면 null이다 */
  title: string | null
  /** 없으면 빈 배열이다 */
  authors: string[]
  /** 없으면 null이다 */
  publisher: string | null
  /** 책 소개. 없으면 null이다 */
  contents: string | null
  /** 정가. 없으면 null이다 */
  price: number | null
  /** API가 준 값 그대로라 0 이하이거나 정가 이상일 수 있다 */
  salePrice: number | null
  /** 구매 링크. 없으면 null이다 */
  url: string | null
  /** 검색 결과에는 항상 있다. API가 준 값이 비어 있으면 `정상판매`다. 찜한 책에는 없다 (COMMON-19) */
  saleStatus?: string
  /** 같은 페이지에 있는 앞의 책과 구분할 수 없으면 true다 (COMMON-18) */
  isDuplicate?: boolean
}

export type BookListResponse = {
  totalCount: number
  lastPage: number
  books: Book[]
}
