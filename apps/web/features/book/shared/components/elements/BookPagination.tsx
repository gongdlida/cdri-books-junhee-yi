import { Pagination } from '@repo/ui/pagination'

import { usePageMove } from '@/features/book/shared/hooks/usePageMove'

interface BookPaginationProps {
  page: number
  lastPage: number
  onPageChange: (page: number) => void
}

/** 한 페이지뿐이면 보이지 않는다. 번호를 누르면 페이지의 맨 위로 올라간다. (SEARCH-03) */
export const BookPagination = ({ page, lastPage, onPageChange }: BookPaginationProps) => {
  const handlePageChange = usePageMove(page, onPageChange)

  if (lastPage <= 1) return null

  return (
    <Pagination
      page={page}
      lastPage={lastPage}
      onPageChange={handlePageChange}
      className='mt-40'
    />
  )
}
