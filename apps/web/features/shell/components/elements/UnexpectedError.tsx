import { Button } from '@repo/ui/button'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Notice } from '@/features/common/components/elements/Notice'

interface UnexpectedErrorProps {
  onRetry: () => void
  /** 다시 불러오지 않고 오류 화면만 닫는다 */
  onReset: () => void
}

export const UnexpectedError = ({ onRetry, onReset }: UnexpectedErrorProps) => {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const [failedSearchParams] = useState(searchParams)

  // Next.js는 경로가 바뀔 때만 오류 화면을 닫는다. `/?query=`에서 `/`로 가면 직접 닫아야 한다. (COMMON-02)
  useEffect(() => {
    if (searchParams !== failedSearchParams) onReset()
  }, [searchParams, failedSearchParams, onReset])

  const handleRetry = () => {
    // 잘못된 응답이 캐시에 남아 있으면 다시 그려도 같은 오류가 난다.
    queryClient.removeQueries()
    onRetry()
  }

  return (
    <Notice
      message='화면을 불러오지 못했어요'
      action={<Button onClick={handleRetry}>다시 시도</Button>}
    />
  )
}
