import { BookItem } from '@/features/book/shared/components/elements/BookItem'
import type { Book } from '@/server/book/search/book-list/contract'

interface BookListProps {
  books: Book[]
}

export const BookList = ({ books }: BookListProps) => {
  return (
    <ul aria-label='도서 검색 결과' className='mt-36'>
      {books.map((book) => (
        <BookItem key={book.id} book={book} />
      ))}
    </ul>
  )
}
