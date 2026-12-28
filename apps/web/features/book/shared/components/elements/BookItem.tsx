import { buttonVariants } from '@repo/ui/button'

import { formatPrice, getSalePrice } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import { BookCover } from './BookCover'

interface BookItemProps {
  book: Book
}

export const BookItem = ({ book }: BookItemProps) => {
  const { thumbnail, title, authors, price, url } = book

  return (
    <li className='flex flex-col gap-16 border-b border-default py-16 md:flex-row md:items-center md:gap-56 md:pr-16 md:pl-48'>
      <div className='flex min-w-0 items-start gap-16 md:flex-1 md:items-center md:gap-48'>
        <BookCover thumbnail={thumbnail} />
        <div className='flex min-w-0 flex-1 flex-col gap-8 md:flex-row md:items-center md:gap-22'>
          <div className='flex min-w-0 flex-col gap-8 md:flex-1 md:flex-row md:items-center md:gap-16'>
            {/* 자리를 2:1로 나누되 글자 폭까지만 차지해, 한쪽이 짧으면 다른 쪽이 남는 자리를 쓴다. (COMMON-13) */}
            <h2 className='line-clamp-2 text-title-sm-bold leading-24 wrap-anywhere break-keep md:max-w-max md:flex-2'>
              {title}
            </h2>
            {/* 세로까지 숨기는 truncate를 쓰면 쉼표와 g의 아래쪽이 잘린다. */}
            <p className='min-w-0 overflow-x-clip text-body-sm-regular text-ellipsis whitespace-nowrap text-secondary md:max-w-max md:flex-1'>
              {authors.join(', ')}
            </p>
          </div>
          <p className='text-title-sm-bold whitespace-nowrap'>
            {formatPrice(getSalePrice(book) ?? price)}
          </p>
        </div>
      </div>
      <a
        href={url}
        target='_blank'
        className={buttonVariants({ className: 'md:min-w-115' })}
      >
        구매하기
      </a>
    </li>
  )
}
