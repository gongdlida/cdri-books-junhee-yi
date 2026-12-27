import { Button } from '@repo/ui/button'

import { Notice } from '@/features/common/components/elements/Notice'

import { FAILURES } from '../../constant'
import { classifyFailure } from '../../transform'

interface SearchErrorProps {
  error: Error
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
