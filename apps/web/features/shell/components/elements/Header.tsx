'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { MENUS, PATHS } from '@/features/shell/constant'

export const Header = () => {
  const pathname = usePathname()

  // 양옆 여백 16px씩을 뺀 내용의 폭이 최대 1200px이다. (D-16)
  return (
    <header className='mx-auto flex max-w-1232 flex-col items-center gap-16 px-16 py-24 md:grid md:min-h-80 md:grid-cols-[1fr_auto_1fr] md:py-0'>
      <Link
        href={PATHS.search}
        className='text-title-lg-bold text-heading md:justify-self-start'
      >
        CERTICOS BOOKS
      </Link>
      <nav aria-label='메뉴' className='flex gap-32 md:gap-56'>
        {MENUS.map(({ href, label }) => {
          const isCurrent = pathname === href

          return (
            <Link
              key={href}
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
        })}
      </nav>
    </header>
  )
}
