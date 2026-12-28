'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

interface QueryStringReaderProps {
  onRead: (queryString: string) => void
}

export const QueryStringReader = ({ onRead }: QueryStringReaderProps) => {
  const queryString = useSearchParams().toString()

  useEffect(() => {
    onRead(queryString)
  }, [queryString, onRead])

  return null
}
