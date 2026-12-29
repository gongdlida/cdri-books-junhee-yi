import { Dialog } from '@repo/ui/dialog'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { ComponentProps } from 'react'

import { PATHS } from '@/features/shell/constant'

interface LogoProps {
  /** 초기화할 검색이 있는지 */
  hasSearch: boolean
  /** 기억하는 검색의 주소. 메뉴의 `도서 검색`과 같다 */
  searchHref: string
}

export const Logo = ({ hasSearch, searchHref }: LogoProps) => {
  const pathname = usePathname()
  const router = useRouter()
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleNavigate: ComponentProps<typeof Link>['onNavigate'] = (event) => {
    if (hasSearch) {
      event.preventDefault()
      // Safari는 마우스로 누른 링크를 선택하지 않아, 다이얼로그가 닫힐 때 돌아올 자리를 잃는다.
      linkRef.current?.focus()
      setIsDialogOpen(true)
    } else if (pathname === PATHS.search) {
      event.preventDefault()
    }
  }

  const handleKeep = () => {
    // 검색 결과를 보고 있으면 옮기지 않는다. 옮기면 방문 기록이 늘어난다. (COMMON-02)
    if (pathname !== PATHS.search) router.push(searchHref)
  }

  const handleConfirm = () => {
    // 같은 페이지에서는 서버를 거치지 않는다. 인터넷이 끊겨도 브라우저의 오류 페이지로 바뀌지 않는다.
    if (pathname === PATHS.search) window.history.pushState(null, '', PATHS.search)
    else router.push(PATHS.search)
  }

  return (
    <>
      <Link
        ref={linkRef}
        href={PATHS.search}
        onNavigate={handleNavigate}
        className='text-title-lg-bold text-heading'
      >
        CERTICOS BOOKS
      </Link>
      <Dialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        message='검색을 초기화할까요?'
        cancelLabel='유지'
        onCancel={handleKeep}
        confirmLabel='초기화'
        onConfirm={handleConfirm}
      />
    </>
  )
}
