import { useEffect, useRef } from 'react'

import { Pagination } from '@repo/ui/pagination'

interface BookPaginationProps {
  page: number
  lastPage: number
  onPageChange: (page: number) => void
}

const scrollToTop = () => {
  const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: isMotionReduced ? 'instant' : 'smooth' })
}

/** 한 페이지뿐이면 보이지 않는다. 번호를 누르면 페이지의 맨 위로 올라간다. (SEARCH-03) */
export const BookPagination = ({ page, lastPage, onPageChange }: BookPaginationProps) => {
  const isPressedRef = useRef(false)

  // Safari는 올라가는 동안 목록이 짧아지면 멈춘다. 옮긴 페이지가 보인 뒤에 다시 올린다.
  useEffect(() => {
    if (!isPressedRef.current) return
    isPressedRef.current = false
    scrollToTop()
  }, [page])

  if (lastPage <= 1) return null

  const handlePageChange = (nextPage: number) => {
    // 현재 페이지를 다시 눌러도 방문 기록을 늘리지 않는다.
    if (nextPage !== page) {
      isPressedRef.current = true
      onPageChange(nextPage)
    }
    scrollToTop()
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
