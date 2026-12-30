import { Button } from '@repo/ui/button'

import { Notice } from '@/features/common/components/elements/Notice'

interface UnexpectedErrorNoticeProps {
  onRetry: () => void
}

export const UnexpectedErrorNotice = ({ onRetry }: UnexpectedErrorNoticeProps) => {
  return (
    <Notice
      message='화면을 불러오지 못했어요'
      action={<Button onClick={onRetry}>다시 시도</Button>}
    />
  )
}
