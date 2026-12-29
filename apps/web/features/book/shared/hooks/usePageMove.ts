import { useEffect, useRef } from 'react'

const scrollToTop = () => {
  const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: isMotionReduced ? 'instant' : 'smooth' })
}

/** 페이지를 옮기고 맨 위로 올라가는 함수를 준다. (SEARCH-03) */
export const usePageMove = (page: number, onPageChange: (page: number) => void) => {
  const isPressedRef = useRef(false)

  // Safari는 올라가는 동안 목록이 짧아지면 멈춘다. 옮긴 페이지가 보인 뒤에 다시 올린다.
  useEffect(() => {
    if (!isPressedRef.current) return
    isPressedRef.current = false
    scrollToTop()
  }, [page])

  return (nextPage: number) => {
    // 같은 페이지를 주소에 또 쓰면 뒤로 가기를 두 번 눌러야 이전 화면으로 간다. (SEARCH-03-11)
    if (nextPage !== page) {
      isPressedRef.current = true
      onPageChange(nextPage)
    }
    scrollToTop()
  }
}
