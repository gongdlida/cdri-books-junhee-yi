import { buttonVariants } from '@repo/ui/button'
import Link from 'next/link'

import { Notice } from '@/features/common/components/elements/Notice'
import { PATHS } from '@/features/shell/constant'

export const NotFound = () => {
  return (
    <Notice
      message='페이지를 찾을 수 없어요'
      action={
        <Link href={PATHS.search} className={buttonVariants()}>
          도서 검색으로 가기
        </Link>
      }
    />
  )
}
