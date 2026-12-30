'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense, useState } from 'react'
import type { ComponentProps } from 'react'

import { Logo } from '@/features/shell/components/elements/Logo'
import { QueryStringReader } from '@/features/shell/components/elements/QueryStringReader'
import { MENUS, PATHS } from '@/features/shell/constant'

const createHref = (path: string, queryString: string) =>
  queryString === '' ? path : `${path}?${queryString}`

export const HeaderLinks = () => {
  const pathname = usePathname()
  // 다른 페이지로 옮기면 주소에서 검색 조건이 사라지므로, 그 페이지를 보는 동안 기억해 둔다. (COMMON-01)
  const [searchQueryString, setSearchQueryString] = useState('')
  const [favoritesQueryString, setFavoritesQueryString] = useState('')
  const hrefs = {
    [PATHS.search]: createHref(PATHS.search, searchQueryString),
    [PATHS.favorites]: createHref(PATHS.favorites, favoritesQueryString),
  }
  const hasSearch = Boolean(new URLSearchParams(searchQueryString).get('query')?.trim())

  // onClick과 달리 새 탭으로 여는 클릭에는 불리지 않는다. (COMMON-01, COMMON-02)
  const createNavigateHandler =
    (path: string): ComponentProps<typeof Link>['onNavigate'] =>
    (event) => {
      if (pathname === path) event.preventDefault()
    }

  return (
    <>
      {/* 주소는 브라우저에서만 읽을 수 있다. 링크까지 감싸면 로고를 다시 만들어 Lighthouse의 LCP가 늦게 나온다. (#111) */}
      <Suspense>
        {pathname === PATHS.search && <QueryStringReader onRead={setSearchQueryString} />}
        {pathname === PATHS.favorites && (
          <QueryStringReader onRead={setFavoritesQueryString} />
        )}
      </Suspense>
      <Logo hasSearch={hasSearch} searchHref={hrefs[PATHS.search]} />
      <nav aria-label='메뉴' className='flex gap-32 md:gap-56'>
        {MENUS.map(({ href, label }) => (
          <Link
            key={href}
            href={hrefs[href]}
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
