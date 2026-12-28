import type { Book } from '@/server/book/search/book-list/contract'

interface BookListProps {
  books: Book[]
}

export const BookList = ({ books }: BookListProps) => {
  return (
    <ul aria-label='도서 검색 결과' className='mt-36'>
      {books.map(({ id, title, authors }) => (
        <li
          key={id}
          className='flex flex-col gap-8 border-b border-default py-16 md:flex-row md:items-center md:gap-16'
        >
          <h2 className='text-title-sm-bold wrap-anywhere break-keep'>{title}</h2>
          <p className='text-body-sm-regular wrap-anywhere text-secondary'>
            {authors.join(', ')}
          </p>
        </li>
      ))}
    </ul>
  )
}
