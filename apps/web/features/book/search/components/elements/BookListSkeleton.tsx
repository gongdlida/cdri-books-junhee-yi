import { SKELETON_ROW_COUNT } from '@/features/book/search/constant'

/**
 * 한 줄의 최소 높이는 제목이 한 줄인 `BookItem`의 높이다. 다르면 결과가 올 때 페이지 번호가 움직인다.
 * 막대는 `BookItem`의 제목, 저자, 출판사 자리에 맞춘다.
 */
export const BookListSkeleton = () => {
  return (
    <ul aria-hidden className='mt-36'>
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <li
          key={index}
          className='flex min-h-191 flex-col gap-8 border-b border-default pt-19 pl-64 md:min-h-101 md:pl-144'
        >
          <div className='mb-3 h-18 w-3/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-2/5' />
          <div className='h-14 w-2/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-1/5' />
          <div className='h-14 w-1/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-1/10' />
        </li>
      ))}
    </ul>
  )
}
