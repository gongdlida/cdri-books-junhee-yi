'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

interface QueryStringReaderProps {
  onRead: (queryString: string) => void
}

/** 주소의 검색 조건을 읽어 알리기만 하고 아무것도 그리지 않는다. */
export const QueryStringReader = ({ onRead }: QueryStringReaderProps) => {
  const queryString = useSearchParams().toString()

  useEffect(() => {
    onRead(queryString)
  }, [queryString, onRead])

  return null
}
