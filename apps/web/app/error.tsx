'use client'

import { Button } from '@repo/ui/button'

import { Notice } from '@/features/common/components/elements/Notice'

type ErrorPageProps = {
  retry: () => void
}

const ErrorPage = ({ retry }: ErrorPageProps) => {
  return (
    <Notice
      message='화면을 불러오지 못했어요'
      action={<Button onClick={() => retry()}>다시 시도</Button>}
    />
  )
}

export default ErrorPage
