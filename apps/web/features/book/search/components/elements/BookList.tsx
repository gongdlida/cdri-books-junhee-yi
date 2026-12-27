import type { Book } from '@/server/book/search/book-list/contract'

interface BookListProps {
  books: Book[]
  /** 새 결과를 기다리는 동안 남겨 둔 목록인지 */
  isStale: boolean
}

export const BookList = ({ books, isStale }: BookListProps) => {
  return (
    <ul
      aria-label='도서 검색 결과'
      aria-busy={isStale}
      className='mt-36 aria-busy:opacity-40'
    >
      {books.map(({ id, title, authors }) => (
        <li
          key={id}
          className='flex flex-col gap-8 border-b border-default py-16 md:flex-row md:items-center md:gap-16'
        >
          <h2 className='text-title-sm-bold leading-24 wrap-anywhere break-keep'>
            {title}
          </h2>
          <p className='text-body-sm-regular wrap-anywhere text-secondary'>
            {authors.join(', ')}
          </p>
        </li>
      ))}
    </ul>
  )
}
