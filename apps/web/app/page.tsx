import type { Metadata } from 'next'

import { BookSearch } from '@/features/book/search/components'

export const metadata: Metadata = {
  title: '도서 검색 | CERTICOS BOOKS',
}

const BookSearchPage = () => {
  return <BookSearch />
}

export default BookSearchPage
