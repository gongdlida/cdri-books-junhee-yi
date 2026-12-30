'use client'

import { notoSansKr } from '@/app/font'
import { UnexpectedErrorNotice } from '@/features/shell/components/elements/UnexpectedErrorNotice'

import '@/app/globals.css'

type GlobalErrorPageProps = {
  retry: () => void
}

/** 헤더처럼 레이아웃에서 난 오류는 error.tsx가 잡지 못한다. 이 화면이 레이아웃을 대신한다. (COMMON-17) */
const GlobalErrorPage = ({ retry }: GlobalErrorPageProps) => {
  return (
    <html lang='ko' className={notoSansKr.variable}>
      <body>
        <title>CERTICOS BOOKS</title>
        <main className='flex min-h-svh flex-col px-16 pb-80'>
          <UnexpectedErrorNotice onRetry={retry} />
        </main>
      </body>
    </html>
  )
}

export default GlobalErrorPage
