import { Button, buttonVariants } from '@repo/ui/button'
import { ArrowIcon } from '@repo/ui/icons/arrowIcon'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

import { BookCover } from '@/features/book/shared/components/elements/BookCover'
import {
  actionVariants,
  arrowVariants,
  bookItemVariants,
  buyLinkVariants,
  creditVariants,
  detailButtonVariants,
  headingVariants,
  infoVariants,
  priceVariants,
  textVariants,
  titleVariants,
} from '@/features/book/shared/components/elements/BookItem/bookItem.variants'
import { BookPrices } from '@/features/book/shared/components/elements/BookPrices'
import { getPrices, isUsable } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

interface BookItemProps {
  book: Book
  /** 표지 위에 겹쳐 놓을 것을 그린다. 큰 표지인지 받는다 */
  renderOnCover: (isLarge: boolean) => ReactNode
}

/** 버튼이 화면 아래에 붙어 있는 동안 표시해 둔다. 토스트가 이 표시를 보고 버튼 위로 올라간다. (COMMON-10) */
const markStuck = (actions: HTMLDivElement) => {
  const observer = new IntersectionObserver(
    ([entry]) => actions.toggleAttribute('data-stuck', entry?.isIntersecting),
    // 화면의 맨 아래 1%에 닿아 있는지만 본다.
    { rootMargin: '-99% 0px 0px' },
  )
  observer.observe(actions)
  return () => {
    observer.disconnect()
    actions.removeAttribute('data-stuck')
  }
}

export const BookItem = ({ book, renderOnCover }: BookItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const itemRef = useRef<HTMLLIElement>(null)
  const {
    thumbnail,
    originalCover,
    title,
    authors,
    publisher,
    contents,
    url,
    saleStatus,
  } = book
  // 가격이 없는 책인지는 여기서만 판단한다. 금액과 버튼의 이름이 함께 따른다. (COMMON-18)
  const prices = getPrices(book)
  // Kakao 문서에 모든 값의 목록이 없어, 두 값과 정확히 같을 때만 살 수 없는 책으로 본다. (D-30)
  const isUnavailable = saleStatus === '품절' || saleStatus === '절판'
  const canBuy = prices !== null && !isUnavailable

  const handleToggle = () => {
    const item = itemRef.current
    if (!item) return
    const { top, bottom } = item.getBoundingClientRect()
    // 접을 때 책의 위쪽이 화면 밖에 있으면 화면의 맨 위로 옮긴다. (COMMON-04)
    const nextTop = isExpanded ? Math.max(top, 0) : top

    // 움직이는 중에 다시 누르면 앞의 움직임이 높이를 재는 데 섞인다.
    item.getAnimations().forEach((animation) => animation.cancel())
    flushSync(() => setIsExpanded(!isExpanded))
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      item.animate(
        {
          height: [`${bottom - nextTop}px`, `${item.getBoundingClientRect().height}px`],
          overflowY: ['clip', 'clip'],
        },
        { duration: 200, easing: 'ease-out' },
      )
    }
    // 높이를 재는 동안 페이지가 짧아져 브라우저가 스크롤을 옮겼으면 되돌리는 일도 한다.
    window.scrollBy(0, item.getBoundingClientRect().top - nextTop)
  }

  return (
    <li ref={itemRef} className={bookItemVariants({ isExpanded })}>
      <div className={infoVariants({ isExpanded })}>
        <BookCover
          thumbnail={thumbnail}
          originalCover={originalCover}
          isLarge={isExpanded}
        >
          {/* 접힌 표지는 칸보다 조금 좁다. 칸 전체를 덮으면 그림의 양옆에 회색 선이 생긴다. */}
          {isUnavailable && (
            <span className='absolute inset-y-0 left-1/2 flex aspect-120/174 -translate-x-1/2 items-center justify-center bg-overlay/65 text-body-sm-bold text-inverse'>
              {saleStatus}
            </span>
          )}
          {renderOnCover(isExpanded)}
        </BookCover>
        <div className={textVariants({ isExpanded })}>
          <div className={headingVariants({ isExpanded })}>
            <h2 className={titleVariants({ isExpanded, isMissing: title === null })}>
              {title ?? '제목 정보 없음'}
            </h2>
            {/* 세로까지 숨기는 truncate를 쓰면 쉼표와 g의 아래쪽이 잘린다. */}
            <p className={creditVariants({ isExpanded })}>
              {authors.length > 0 ? authors.join(', ') : '저자 정보 없음'}
            </p>
            <p className={creditVariants({ isExpanded })}>
              {publisher ?? '출판사 정보 없음'}
            </p>
          </div>
          {isExpanded ? (
            <div className='flex flex-col gap-18'>
              <h3 className='text-body-sm-bold'>책 소개</h3>
              <p className='text-body-xs-regular leading-16 wrap-anywhere break-keep'>
                {contents ?? '책 소개가 없습니다.'}
              </p>
            </div>
          ) : (
            <div className={priceVariants()}>
              <BookPrices prices={prices} isExpanded={false} />
            </div>
          )}
        </div>
      </div>
      {isExpanded && (
        <div className='flex justify-end md:col-start-2 md:row-start-2'>
          <BookPrices prices={prices} isExpanded />
        </div>
      )}
      {/* 버튼을 다시 만들면 키보드로 선택한 자리를 잃어, 펼쳐도 같은 요소를 두고 자리만 바꾼다. */}
      <div ref={isExpanded ? markStuck : null} className={actionVariants({ isExpanded })}>
        {url === null ? (
          <Button disabled className={buyLinkVariants({ isExpanded })}>
            판매처 없음
          </Button>
        ) : (
          <a
            href={url}
            target='_blank'
            className={buttonVariants({
              variant: canBuy ? 'primary' : 'primaryOutline',
              className: buyLinkVariants({ isExpanded }),
            })}
          >
            {canBuy ? '구매하기' : '판매처 확인'}
          </a>
        )}
        <Button
          variant='secondary'
          disabled={!isUsable(book)}
          aria-expanded={isExpanded}
          onClick={handleToggle}
          className={detailButtonVariants({ isExpanded })}
        >
          상세보기
          <ArrowIcon className={arrowVariants({ isExpanded })} />
        </Button>
      </div>
    </li>
  )
}
