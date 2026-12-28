import { Button } from '@repo/ui/button'

import { useCanGoBack } from '@/features/book/shared/hooks/useCanGoBack'
import { Notice } from '@/features/common/components/elements/Notice'

interface FailureNoticeProps {
  message: string
  /** 다시 시도해도 소용없는 실패이면 넘기지 않는다 */
  onRetry?: () => void
}

export const FailureNotice = ({ message, onRetry }: FailureNoticeProps) => {
  const canGoBack = useCanGoBack()

  return (
    <Notice
      message={message}
      action={
        (onRetry || canGoBack) && (
          <div className='flex flex-wrap justify-center gap-8'>
            {onRetry && <Button onClick={onRetry}>다시 시도</Button>}
            {canGoBack && (
              <Button variant='secondary' onClick={() => window.history.back()}>
                뒤로 가기
              </Button>
            )}
          </div>
        )
      }
    />
  )
}
