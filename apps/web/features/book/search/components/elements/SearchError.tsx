import { Button } from '@repo/ui/button'

import { FAILURES } from '@/features/book/search/constant'
import { classifyFailure } from '@/features/book/search/transform'
import { Notice } from '@/features/common/components/elements/Notice'

interface SearchErrorProps {
  error: Error | null
  onRetry: () => void
}

export const SearchError = ({ error, onRetry }: SearchErrorProps) => {
  const { message, canRetry } = FAILURES[classifyFailure(error)]

  return (
    <Notice
      message={message}
      action={canRetry && <Button onClick={onRetry}>다시 시도</Button>}
    />
  )
}
