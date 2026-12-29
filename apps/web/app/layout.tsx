import { QueryProvider } from '@repo/react-query'
import { ToastRegion } from '@repo/ui/toast'
import type { Metadata } from 'next'
import { Noto_Sans_KR } from 'next/font/google'
import type { ReactNode } from 'react'

import { Header } from '@/features/shell/components/elements/Header'

import '@/app/globals.css'

// 원가에 쓰는 굵기 350을 표현하려고 가변 글꼴로 불러온다.
const notoSansKr = Noto_Sans_KR({
  weight: 'variable',
  subsets: ['latin'],
  variable: '--font-noto-sans-kr',
})

export const metadata: Metadata = {
  title: 'CERTICOS BOOKS',
  description: '책을 검색하고 마음에 드는 책을 찜해 두는 서비스',
}

type RootLayoutProps = {
  children: ReactNode
}

const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    <html lang='ko' className={notoSansKr.variable}>
      <body className='group'>
        {/* 팝업이 z-index와 상관없이 화면 위에 놓이게 한다. */}
        <div className='isolate'>
          <QueryProvider>
            <Header />
            {/* 양옆 여백 16px씩을 뺀 내용의 폭이 최대 960px이다. (D-16) */}
            <main className='mx-auto max-w-992 px-16 pt-40 pb-80 md:pt-80'>
              {children}
            </main>
          </QueryProvider>
        </div>
        {/* 화면 아래에 붙은 버튼이 있으면 그 버튼에서 16px 위에 띄운다. */}
        <ToastRegion className='group-has-data-stuck:bottom-80' />
      </body>
    </html>
  )
}

export default RootLayout
