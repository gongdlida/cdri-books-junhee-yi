import { Button, buttonVariants } from '@repo/ui/button'
import { ArrowIcon } from '@repo/ui/icons/arrowIcon'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { BookCover } from '@/features/book/shared/components/elements/BookCover'
import { BookPrices } from '@/features/book/shared/components/elements/BookPrices'
import { formatPrice, getSalePrice } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import {
  actionVariants,
  arrowVariants,
  bookItemVariants,
  buyLinkVariants,
  creditVariants,
  detailButtonVariants,
  headingVariants,
  infoVariants,
  textVariants,
  titleVariants,
} from './bookItem.variants'

interface BookItemProps {
  book: Book
  /** 표지 위에 겹쳐 놓을 것을 그린다. 큰 표지인지 받는다 */
  renderOnCover: (isLarge: boolean) => ReactNode
}

export const BookItem = ({ book, renderOnCover }: BookItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const { thumbnail, originalCover, title, authors, publisher, contents, price, url } =
    book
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
            <p className={creditVariants({ isExpanded })}>{authors.join(', ')}</p>
            <p className={creditVariants({ isExpanded })}>{publisher}</p>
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
      {isExpanded && (
        <div className='md:col-start-2 md:row-start-2'>
          <BookPrices price={price} salePrice={salePrice} />
        </div>
      )}
      {/* 버튼을 다시 만들면 키보드로 선택한 자리를 잃어, 펼쳐도 같은 요소를 두고 자리만 바꾼다. */}
      <div className={actionVariants({ isExpanded })}>
        <a
          href={url}
          target='_blank'
          className={buttonVariants({ className: buyLinkVariants({ isExpanded }) })}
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
