'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface MenuLinkProps {
  path: string
  label: string
  /** 페이지 안의 특정 화면으로 갈 때의 주소 */
  href?: string
}

export const MenuLink = ({ path, label, href = path }: MenuLinkProps) => {
  const isCurrent = usePathname() === path

  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      // onClick과 달리 새 탭으로 여는 클릭에는 불리지 않는다. (COMMON-01)
      onNavigate={(event) => {
        if (isCurrent) event.preventDefault()
      }}
      className='border-b border-transparent pt-7 pb-6 text-body-lg-regular aria-[current=page]:border-primary'
    >
      {label}
    </Link>
  )
}
