'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentProps } from 'react'

import { MENUS, PATHS } from '@/features/shell/constant'

interface HeaderLinksProps {
  /** 도서 검색에서 마지막으로 보던 화면의 주소 */
  searchHref: string
}

export const HeaderLinks = ({ searchHref }: HeaderLinksProps) => {
  const pathname = usePathname()

  // onClick과 달리 새 탭으로 여는 클릭에는 불리지 않는다. (COMMON-01, COMMON-02)
  const createNavigateHandler =
    (path: string): ComponentProps<typeof Link>['onNavigate'] =>
    (event) => {
      if (pathname === path) event.preventDefault()
    }

  return (
    <>
      <Link
        href={searchHref}
        onNavigate={createNavigateHandler(PATHS.search)}
        className='text-title-lg-bold text-heading md:justify-self-start'
      >
        CERTICOS BOOKS
      </Link>
      <nav aria-label='메뉴' className='flex gap-32 md:gap-56'>
        {MENUS.map(({ href, label }) => (
          <Link
            key={href}
            href={href === PATHS.search ? searchHref : href}
            aria-current={pathname === href ? 'page' : undefined}
            onNavigate={createNavigateHandler(href)}
            className='border-b border-transparent pt-7 pb-6 text-body-lg-regular aria-[current=page]:border-primary'
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  )
}
