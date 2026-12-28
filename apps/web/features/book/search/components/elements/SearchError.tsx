import { FAILURES } from '@/features/book/search/constant'
import { classifyFailure } from '@/features/book/search/transform'
import { FailureNotice } from '@/features/book/shared/components/elements/FailureNotice'

interface SearchErrorProps {
  error: Error | null
  onRetry: () => void
}

export const SearchError = ({ error, onRetry }: SearchErrorProps) => {
  const { message, canRetry } = FAILURES[classifyFailure(error)]

  return <FailureNotice message={message} onRetry={canRetry ? onRetry : undefined} />
}
