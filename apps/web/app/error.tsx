'use client'

import { UnexpectedError } from '@/features/common/components/elements/UnexpectedError'

type ErrorPageProps = {
  retry: () => void
  reset: () => void
}

const ErrorPage = ({ retry, reset }: ErrorPageProps) => {
  return <UnexpectedError onRetry={retry} onReset={reset} />
}

export default ErrorPage
