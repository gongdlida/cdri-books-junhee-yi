import { HttpError, NetworkError, ParseError } from '@repo/http'
import { QueryClient } from '@tanstack/react-query'

const MAX_RETRIES = 1

// 다시 보내도 결과가 같거나 바로 알려야 하는 실패다.
const isFinalError = (error: Error) => {
  if (error instanceof NetworkError || error instanceof ParseError) return true
  if (!(error instanceof HttpError)) return false
  return error.status < 500 || error.status === 503
}

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // 기본값은 인터넷이 끊기면 실패로 알리지 않고 멈춰서 기다린다.
        networkMode: 'always',
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES && !isFinalError(error),
      },
      mutations: { networkMode: 'always', retry: false },
    },
  })
