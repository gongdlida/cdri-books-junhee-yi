import { Button, buttonVariants } from '@repo/ui/button'
import { ArrowIcon } from '@repo/ui/icons/arrowIcon'
import { useState } from 'react'

import { formatPrice, getSalePrice } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import { BookCover } from './BookCover'
import { BookPrices } from './BookPrices'

interface BookItemProps {
  book: Book
}

export const BookItem = ({ book }: BookItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const { thumbnail, title, authors, contents, price, url } = book
  const salePrice = getSalePrice(book)

  return (
    <li
      className={
        isExpanded
          ? 'flex flex-col gap-32 border-b border-default pt-24 pb-40 md:flex-row md:gap-48 md:pr-16 md:pl-54'
          : 'flex flex-col gap-16 border-b border-default py-16 md:flex-row md:items-center md:gap-56 md:pr-16 md:pl-48'
      }
    >
      <div
        className={
          isExpanded
            ? 'flex min-w-0 flex-col gap-32 md:flex-1 md:flex-row md:items-start'
            : 'flex min-w-0 items-start gap-16 md:flex-1 md:items-center md:gap-48'
        }
      >
        <BookCover thumbnail={thumbnail} isLarge={isExpanded} />
        <div
          className={
            isExpanded
              ? 'flex min-w-0 flex-col gap-26 md:flex-1 md:pt-20'
              : 'flex min-w-0 flex-1 flex-col gap-8 md:flex-row md:items-center md:gap-22'
          }
        >
          <div
            className={
              isExpanded
                ? 'flex min-w-0 flex-col gap-8'
                : 'flex min-w-0 flex-col gap-8 md:flex-1'
            }
          >
            <h2
              className={
                isExpanded
                  ? 'text-title-sm-bold leading-24 wrap-anywhere break-keep'
                  : 'line-clamp-2 text-title-sm-bold leading-24 wrap-anywhere break-keep'
              }
            >
              {title}
            </h2>
            {/* 세로까지 숨기는 truncate를 쓰면 쉼표와 g의 아래쪽이 잘린다. */}
            <p
              className={
                isExpanded
                  ? 'text-body-sm-regular leading-22 wrap-anywhere break-keep text-secondary'
                  : 'overflow-x-clip text-body-sm-regular text-ellipsis whitespace-nowrap text-secondary'
              }
            >
              {authors.join(', ')}
            </p>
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
      <div
        className={
          isExpanded
            ? 'grid grid-cols-2 gap-x-8 gap-y-24 md:w-240 md:grid-cols-1 md:grid-rows-1 md:gap-y-32'
            : 'grid grid-cols-2 gap-8'
        }
      >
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
          className={
            isExpanded
              ? 'md:row-start-1 md:mt-2 md:w-115 md:self-start md:justify-self-end'
              : 'md:min-w-115'
          }
        >
          상세보기
          <ArrowIcon className={isExpanded ? 'shrink-0 rotate-180' : 'shrink-0'} />
        </Button>
      </div>
    </li>
  )
}
