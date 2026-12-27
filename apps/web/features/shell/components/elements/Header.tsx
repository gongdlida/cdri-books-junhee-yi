import { Suspense } from 'react'

import { PATHS } from '@/features/shell/constant'

import { HeaderLinks } from './HeaderLinks'
import { RememberedHeaderLinks } from './RememberedHeaderLinks'

export const Header = () => {
  // 본문과 달리 양옆 여백을 포함한 폭이 최대 1200px이다. (D-16)
  return (
    <header className='mx-auto flex max-w-1200 flex-col items-center gap-16 px-16 py-24 md:grid md:min-h-80 md:grid-cols-[1fr_auto_1fr] md:py-0'>
      {/* 주소의 검색 조건은 브라우저에서만 읽을 수 있어, 처음 받은 HTML에는 검색 전 화면으로 가는 링크를 둔다. */}
      <Suspense fallback={<HeaderLinks searchHref={PATHS.search} />}>
        <RememberedHeaderLinks />
      </Suspense>
    </header>
  )
}
