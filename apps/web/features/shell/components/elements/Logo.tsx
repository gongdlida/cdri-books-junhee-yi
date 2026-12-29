import { Dialog } from '@repo/ui/dialog'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { ComponentProps } from 'react'

import { PATHS } from '@/features/shell/constant'

interface LogoProps {
  /** 초기화할 검색이 있는지 */
  hasSearch: boolean
}

export const Logo = ({ hasSearch }: LogoProps) => {
  const pathname = usePathname()
  const router = useRouter()
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  // onClick과 달리 새 탭으로 여는 클릭에는 불리지 않는다. (COMMON-02)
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
        className='text-title-lg-bold text-heading md:justify-self-start'
      >
        CERTICOS BOOKS
      </Link>
      <Dialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        message='검색을 초기화할까요?'
        confirmLabel='초기화'
        onConfirm={handleConfirm}
      />
    </>
  )
}
