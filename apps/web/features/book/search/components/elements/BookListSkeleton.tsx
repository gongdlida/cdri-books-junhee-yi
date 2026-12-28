import { SKELETON_ROW_COUNT } from '@/features/book/search/constant'

/**
 * 한 줄의 최소 높이는 제목이 한 줄인 `BookItem`의 높이다. 다르면 결과가 올 때 페이지 번호가 움직인다.
 * 막대는 `BookItem`의 제목과 저자 자리에 맞춘다.
 */
export const BookListSkeleton = () => {
  return (
    <ul aria-hidden className='mt-36'>
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <li
          key={index}
          className='flex min-h-169 flex-col gap-11 border-b border-default pt-19 pl-64 md:min-h-101 md:flex-row md:items-center md:gap-16 md:pt-0 md:pl-144'
        >
          <div className='h-18 w-3/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-2/5' />
          <div className='h-14 w-2/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-1/5' />
        </li>
      ))}
    </ul>
  )
}
