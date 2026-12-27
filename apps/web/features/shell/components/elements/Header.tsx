import Link from 'next/link'
import { Suspense } from 'react'

import { MENUS, PATHS } from '@/features/shell/constant'

import { MenuLink } from './MenuLink'
import { SearchMenuLink } from './SearchMenuLink'

export const Header = () => {
  // 본문과 달리 양옆 여백을 포함한 폭이 최대 1200px이다. (D-16)
  return (
    <header className='mx-auto flex max-w-1200 flex-col items-center gap-16 px-16 py-24 md:grid md:min-h-80 md:grid-cols-[1fr_auto_1fr] md:py-0'>
      <Link
        href={PATHS.search}
        className='text-title-lg-bold text-heading md:justify-self-start'
      >
        CERTICOS BOOKS
      </Link>
      <nav aria-label='메뉴' className='flex gap-32 md:gap-56'>
        {/* 주소의 검색 조건은 브라우저에서만 읽을 수 있어, 처음 받은 HTML에는 검색 전 화면으로 가는 메뉴를 둔다. */}
        <Suspense fallback={<MenuLink {...MENUS.search} />}>
          <SearchMenuLink />
        </Suspense>
        <MenuLink {...MENUS.favorites} />
      </nav>
    </header>
  )
}
