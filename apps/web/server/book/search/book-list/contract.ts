import 'server-only'

export type BookListRequest = {
  query: string
  page: number
}

export type Book = {
  /** 받은 목록 안에서만 책을 구분한다. 링크가 없는 책은 순서로 만들어 다시 받으면 바뀔 수 있다 */
  id: string
  title: string
  authors: string[]
}

export type BookListResponse = {
  totalCount: number
  lastPage: number
  books: Book[]
}
