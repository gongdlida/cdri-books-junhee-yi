import { SKELETON_ROW_COUNT } from '@/features/book/search/constant'

/** 한 줄의 높이와 배치를 `BookList`와 같게 둔다. 다르면 결과가 올 때 페이지 번호가 움직인다. */
export const BookListSkeleton = () => {
  return (
    <ul aria-hidden className='mt-36'>
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <li
          key={index}
          className='flex flex-col gap-8 border-b border-default py-16 md:flex-row md:items-center md:gap-16'
        >
          <div className='h-18 w-3/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-2/5' />
          <div className='h-14 w-2/5 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none md:w-1/5' />
        </li>
      ))}
    </ul>
  )
}
