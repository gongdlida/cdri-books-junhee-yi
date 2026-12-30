import { SKELETON_ROW_COUNT } from '@/features/book/search/constant'
import { coverVariants } from '@/features/book/shared/components/elements/BookCover/bookCover.variants'
import {
  actionVariants,
  bookItemVariants,
  headingVariants,
  infoVariants,
  priceVariants,
  textVariants,
} from '@/features/book/shared/components/elements/BookItem/bookItem.variants'

/**
 * 접힌 `BookItem`과 배치를 함께 쓰고, 막대의 높이는 그 자리의 글자와 버튼에 맞춘다.
 * 다르면 결과가 올 때 페이지 번호가 움직인다. (SEARCH-17-15)
 */
export const BookListSkeleton = () => {
  return (
    <ul aria-hidden className='mt-36'>
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <li key={index} className={bookItemVariants({ isExpanded: false })}>
          <div
            className={infoVariants({
              isExpanded: false,
              className: 'animate-pulse motion-reduce:animate-none',
            })}
          >
            <div
              className={coverVariants({
                isLarge: false,
                className: 'rounded-lg bg-secondary',
              })}
            />
            <div className={textVariants({ isExpanded: false })}>
              <div className={headingVariants({ isExpanded: false })}>
                <div className='my-3 h-18 w-3/5 rounded-lg bg-secondary' />
                <div className='h-14 w-2/5 rounded-lg bg-secondary' />
                <div className='h-14 w-1/5 rounded-lg bg-secondary' />
              </div>
              <div className={priceVariants()}>
                <div className='h-18 w-75 rounded-lg bg-secondary' />
              </div>
            </div>
          </div>
          <div
            className={actionVariants({
              isExpanded: false,
              className: 'animate-pulse motion-reduce:animate-none',
            })}
          >
            <div className='h-control-md rounded-lg bg-secondary md:mt-10 md:w-122' />
            <div className='h-control-md rounded-lg bg-secondary md:mt-10 md:w-122' />
          </div>
        </li>
      ))}
    </ul>
  )
}
