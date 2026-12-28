import { useEffect } from 'react'

interface PageCorrection {
  pageInAddress: string | null
  /** 화면에 보여준 페이지. 아직 정해지지 않았으면 undefined다 */
  shownPage: number | undefined
  /** 주소의 페이지 번호를 보여준 페이지로 바로잡을 때 부른다 */
  onPageCorrect: (page: number) => void
}

/** 주소의 페이지 번호가 보여준 페이지와 다르면 알린다. 번호가 없는 주소는 그대로 둔다. (APP-08) */
export const usePageCorrection = ({
  pageInAddress,
  shownPage,
  onPageCorrect,
}: PageCorrection) => {
  useEffect(() => {
    if (shownPage === undefined || pageInAddress === null) return
    if (pageInAddress !== String(shownPage)) onPageCorrect(shownPage)
  }, [pageInAddress, shownPage, onPageCorrect])
}
