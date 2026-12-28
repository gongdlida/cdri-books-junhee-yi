import { Button, buttonVariants } from '@repo/ui/button'
import { ArrowIcon } from '@repo/ui/icons/arrowIcon'
import { cva } from 'class-variance-authority'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { formatPrice, getSalePrice } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import { BookCover } from './BookCover'
import { BookPrices } from './BookPrices'

const bookItemVariants = cva(
  'flex flex-col border-b border-default md:flex-row md:pr-16',
  {
    variants: {
      isExpanded: {
        true: 'gap-32 pt-24 pb-40 md:gap-48 md:pl-54',
        false: 'gap-16 py-16 md:items-center md:gap-56 md:pl-48',
      },
    },
  },
)

const infoVariants = cva('flex min-w-0 md:flex-1', {
  variants: {
    isExpanded: {
      true: 'flex-col gap-32 md:flex-row md:items-start',
      false: 'items-start gap-16 md:items-center md:gap-48',
    },
  },
})

const textVariants = cva('flex min-w-0 flex-col', {
  variants: {
    isExpanded: {
      true: 'gap-26 md:flex-1 md:pt-20',
      false: 'flex-1 gap-8 md:flex-row md:items-center md:gap-22',
    },
  },
})

const headingVariants = cva('flex min-w-0 flex-col gap-8', {
  variants: {
    isExpanded: {
      false: 'md:flex-1',
    },
  },
})

const titleVariants = cva('text-title-sm-bold leading-24 wrap-anywhere break-keep', {
  variants: {
    isExpanded: {
      false: 'line-clamp-2',
    },
  },
})

const authorVariants = cva('text-body-sm-regular text-secondary', {
  variants: {
    isExpanded: {
      true: 'leading-22 wrap-anywhere break-keep',
      false: 'overflow-x-clip text-ellipsis whitespace-nowrap',
    },
  },
})

const actionVariants = cva('grid grid-cols-2', {
  variants: {
    isExpanded: {
      true: 'gap-x-8 gap-y-24 md:w-240 md:grid-cols-1 md:grid-rows-1 md:gap-y-32',
      false: 'gap-8',
    },
  },
})

const detailButtonVariants = cva('', {
  variants: {
    isExpanded: {
      true: 'md:row-start-1 md:mt-2 md:w-115 md:self-start md:justify-self-end',
      false: 'md:min-w-115',
    },
  },
})

const arrowVariants = cva('shrink-0', {
  variants: {
    isExpanded: {
      true: 'rotate-180',
    },
  },
})

interface BookItemProps {
  book: Book
  /** 표지 위에 겹쳐 놓을 것을 그린다. 큰 표지인지 받는다 */
  renderOnCover: (isLarge: boolean) => ReactNode
}

export const BookItem = ({ book, renderOnCover }: BookItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const { thumbnail, originalCover, title, authors, contents, price, url } = book
  const salePrice = getSalePrice(book)

  return (
    <li className={bookItemVariants({ isExpanded })}>
      <div className={infoVariants({ isExpanded })}>
        <BookCover
          thumbnail={thumbnail}
          originalCover={originalCover}
          isLarge={isExpanded}
        >
          {renderOnCover(isExpanded)}
        </BookCover>
        <div className={textVariants({ isExpanded })}>
          <div className={headingVariants({ isExpanded })}>
            <h2 className={titleVariants({ isExpanded })}>{title}</h2>
            {/* 세로까지 숨기는 truncate를 쓰면 쉼표와 g의 아래쪽이 잘린다. */}
            <p className={authorVariants({ isExpanded })}>{authors.join(', ')}</p>
          </div>
          {isExpanded ? (
            <div className='flex flex-col gap-18'>
              <h3 className='text-body-sm-bold'>책 소개</h3>
              <p className='text-body-xs-regular leading-16 wrap-anywhere break-keep'>
                {contents}
              </p>
            </div>
          ) : (
            <p className='text-title-sm-bold whitespace-nowrap'>
              {formatPrice(salePrice ?? price)}
            </p>
          )}
        </div>
      </div>
      {/* 버튼을 다시 만들면 키보드로 선택한 자리를 잃어, 펼쳐도 같은 순서로 두고 보이는 줄만 바꾼다. */}
      <div className={actionVariants({ isExpanded })}>
        {isExpanded && (
          <div className='col-span-full'>
            <BookPrices price={price} salePrice={salePrice} />
          </div>
        )}
        <a
          href={url}
          target='_blank'
          className={buttonVariants({ className: 'md:min-w-115' })}
        >
          구매하기
        </a>
        <Button
          variant='secondary'
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          className={detailButtonVariants({ isExpanded })}
        >
          상세보기
          <ArrowIcon className={arrowVariants({ isExpanded })} />
        </Button>
      </div>
    </li>
  )
}
