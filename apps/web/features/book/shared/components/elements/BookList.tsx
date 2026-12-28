import { BookItem } from '@/features/book/shared/components/elements/BookItem'
import { FavoriteButton } from '@/features/book/shared/components/elements/FavoriteButton'
import type { Book } from '@/server/book/search/book-list/contract'

interface BookListProps {
  /** 화면 낭독기가 읽는 목록의 이름 */
  label: string
  books: Book[]
}

export const BookList = ({ label, books }: BookListProps) => {
  return (
    <ul aria-label={label} className='mt-36'>
      {books.map((book) => (
        <BookItem
          key={book.id}
          book={book}
          renderOnCover={(isLarge) => <FavoriteButton book={book} isLarge={isLarge} />}
        />
      ))}
    </ul>
  )
}
