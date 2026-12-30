import 'server-only'

import { MAX_PAGE, PAGE_SIZE } from '@/server/book/search/book-list/constant'
import type { Book, BookListResponse } from '@/server/book/search/book-list/contract'
import type { KakaoBook, KakaoBookSearch } from '@/server/upstream/kakao/schema'

const getLastPage = ({ meta, documents }: KakaoBookSearch, page: number) => {
  const calculated = Math.ceil(meta.total_count / PAGE_SIZE)
  const lastPage = Math.min(Math.max(calculated, 1), MAX_PAGE)
  // 중복된 책이 빠지면 계산보다 일찍 끝난다.
  return meta.is_end && documents.length > 0 ? Math.min(page, lastPage) : lastPage
}

/** ISBN13, ISBN10, 도서 링크 순서로 있는 것을 쓴다. 모두 없으면 제목, 저자, 출판사로 만든다. (D-17) */
const createBookId = ({ isbn, url, title, authors, publisher }: KakaoBook) => {
  const isbns = isbn.split(' ')
  return (
    isbns.find(({ length }) => length === 13) ??
    isbns.find(({ length }) => length === 10) ??
    url ??
    JSON.stringify([title, authors, publisher])
  )
}

/** Kakao 문서에 없는 방법이다. `fname`은 http로 오고, https로도 같은 그림을 받는다. (COMMON-14) */
const findOriginalCover = ({ thumbnail }: KakaoBook) => {
  if (thumbnail === null) return null
  const address = new URL(thumbnail).searchParams
    .get('fname')
    ?.replace(/^http:/, 'https:')
  return address?.startsWith('https://') ? address : null
}

const createBook = (book: KakaoBook): Book => ({
  id: createBookId(book),
  thumbnail: book.thumbnail,
  originalCover: findOriginalCover(book),
  title: book.title,
  // 빈 이름만 있으면 저자가 없는 책이다. (COMMON-18)
  authors: book.authors.filter((name) => name.trim() !== ''),
  publisher: book.publisher,
  contents: book.contents,
  price: book.price,
  salePrice: book.sale_price,
  url: book.url,
})

export const createBookListResponse = (
  result: KakaoBookSearch,
  page: number,
): BookListResponse => ({
  totalCount: result.meta.total_count,
  lastPage: getLastPage(result, page),
  books: result.documents.map(createBook),
})
