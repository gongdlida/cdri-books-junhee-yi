import 'server-only'

import { createHttpClient, HttpError, TimeoutError } from '@repo/http'

import { BffError } from '@/server/common/error'

import { bookSearchSchema, errorSchema } from './schema'
import type { KakaoBookSearch } from './schema'

type BookSearchParams = {
  query: string
  page: number
  size: number
}

const kakaoClient = createHttpClient({
  baseUrl: 'https://dapi.kakao.com',
  timeoutMs: 3000,
})

const isQuotaExceeded = ({ status, body }: HttpError) => {
  if (status === 429) return true
  const { data } = errorSchema.safeParse(body)
  return data?.errorType === 'RequestThrottled' || data?.code === -10
}

const convertError = (error: unknown) => {
  if (error instanceof TimeoutError) {
    return new BffError(504, 'UPSTREAM_TIMEOUT', { cause: error })
  }
  if (!(error instanceof HttpError)) {
    return new BffError(502, 'UPSTREAM_FAILED', { cause: error })
  }

  const options = { cause: error, upstreamStatus: error.status }
  if (isQuotaExceeded(error)) return new BffError(503, 'QUOTA_EXCEEDED', options)
  if (error.status === 401 || error.status === 403) {
    return new BffError(503, 'SERVICE_UNAVAILABLE', options)
  }
  if (error.status < 500) return new BffError(error.status, 'UPSTREAM_REJECTED', options)
  return new BffError(502, 'UPSTREAM_FAILED', options)
}

export const searchBooks = async ({
  query,
  page,
  size,
}: BookSearchParams): Promise<KakaoBookSearch> => {
  const apiKey = process.env.KAKAO_REST_API_KEY
  if (!apiKey) throw new BffError(503, 'SERVICE_UNAVAILABLE')

  const params = new URLSearchParams({ query, page: String(page), size: String(size) })
  const body = await kakaoClient
    .get(`/v3/search/book?${params}`, { headers: { Authorization: `KakaoAK ${apiKey}` } })
    .catch((error: unknown) => {
      throw convertError(error)
    })

  const result = bookSearchSchema.safeParse(body)
  if (!result.success) {
    throw new BffError(502, 'UPSTREAM_FAILED', {
      cause: result.error,
      upstreamStatus: 200,
    })
  }
  return result.data
}
