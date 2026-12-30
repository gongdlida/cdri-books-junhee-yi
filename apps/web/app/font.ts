import { Noto_Sans_KR } from 'next/font/google'

// 원가에 쓰는 굵기 350을 표현하려고 가변 글꼴로 불러온다.
export const notoSansKr = Noto_Sans_KR({
  weight: 'variable',
  subsets: ['latin'],
  variable: '--font-noto-sans-kr',
})
