import { Pagination } from '@repo/ui/pagination'

interface BookPaginationProps {
  page: number
  lastPage: number
  onPageChange: (page: number) => void
}

/** 한 페이지뿐이면 보이지 않는다. 번호를 누르면 페이지의 맨 위로 올라간다. (SEARCH-03) */
export const BookPagination = ({ page, lastPage, onPageChange }: BookPaginationProps) => {
  if (lastPage <= 1) return null

  const handlePageChange = (nextPage: number) => {
    // 현재 페이지를 다시 눌러도 방문 기록을 늘리지 않는다.
    if (nextPage !== page) onPageChange(nextPage)
    const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: isMotionReduced ? 'instant' : 'smooth' })
  }

  return (
    <Pagination
      page={page}
      lastPage={lastPage}
      onPageChange={handlePageChange}
      className='mt-40'
    />
  )
}
