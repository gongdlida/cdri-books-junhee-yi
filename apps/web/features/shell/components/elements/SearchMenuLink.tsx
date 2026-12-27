'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useState } from 'react'

import { MENUS, PATHS } from '@/features/shell/constant'

import { MenuLink } from './MenuLink'

export const SearchMenuLink = () => {
  const isSearchPage = usePathname() === PATHS.search
  const queryString = useSearchParams().toString()
  const [lastQueryString, setLastQueryString] = useState('')

  // 다른 페이지로 옮기면 주소에서 검색 조건이 사라지므로, 도서 검색을 보는 동안 기억해 둔다. (COMMON-01)
  if (isSearchPage && queryString !== lastQueryString) setLastQueryString(queryString)

  const href =
    lastQueryString === '' ? PATHS.search : `${PATHS.search}?${lastQueryString}`

  return <MenuLink {...MENUS.search} href={href} />
}
