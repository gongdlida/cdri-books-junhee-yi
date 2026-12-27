import 'server-only'

export type BookListRequest = {
  query: string
  page: number
}

export type Book = {
  /** 목록에서 책을 구분하는 값 */
  id: string
  title: string
  authors: string[]
}

export type BookListResponse = {
  totalCount: number
  lastPage: number
  books: Book[]
}
