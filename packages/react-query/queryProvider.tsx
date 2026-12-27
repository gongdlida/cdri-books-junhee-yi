'use client'

import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { createQueryClient } from './create-query-client'

let browserQueryClient: QueryClient | undefined

// 서버에서는 다른 사용자의 데이터가 섞이지 않게 매번 새로 만들고, 브라우저에서는 하나를 계속 쓴다.
const getQueryClient = () => {
  if (typeof window === 'undefined') return createQueryClient()
  browserQueryClient ??= createQueryClient()
  return browserQueryClient
}

type QueryProviderProps = {
  children: ReactNode
}

export const QueryProvider = ({ children }: QueryProviderProps) => {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
}
