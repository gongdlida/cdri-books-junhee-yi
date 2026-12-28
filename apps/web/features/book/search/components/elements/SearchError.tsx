import { Button } from '@repo/ui/button'

import { FAILURES } from '@/features/book/search/constant'
import { useCanGoBack } from '@/features/book/search/hooks/useCanGoBack'
import { classifyFailure } from '@/features/book/search/transform'
import { Notice } from '@/features/common/components/elements/Notice'

interface SearchErrorProps {
  error: Error | null
  onRetry: () => void
}

export const SearchError = ({ error, onRetry }: SearchErrorProps) => {
  const canGoBack = useCanGoBack()
  const { message, canRetry } = FAILURES[classifyFailure(error)]

  return (
    <Notice
      message={message}
      action={
        (canRetry || canGoBack) && (
          <div className='flex flex-wrap justify-center gap-8'>
            {canRetry && <Button onClick={onRetry}>다시 시도</Button>}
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
