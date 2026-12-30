import 'server-only'

import { createHttpClient, HttpError, ParseError, TimeoutError } from '@repo/http'

import { BffError } from '@/server/common/error'
import { bookSearchSchema, errorSchema } from '@/server/upstream/kakao/schema'
import type { KakaoBookSearch } from '@/server/upstream/kakao/schema'

type BookSearchParams = {
  query: string
  target?: string
  page: number
  size: number
}

const kakaoClient = createHttpClient({
  baseUrl: 'https://dapi.kakao.com',
  timeoutMs: 3000,
})

const isQuotaExceeded = ({ status, body }: HttpError) => {
  if (status === 429) return true
  return errorSchema.safeParse(body).data?.code === -10
}

const convertError = (error: unknown) => {
  if (error instanceof TimeoutError) {
    return new BffError('UPSTREAM_TIMEOUT', { cause: error })
  }
  // ParseError는 Kakao가 성공했다고 답했을 때만 나고, 상태를 담고 있지 않다.
  if (error instanceof ParseError) {
    return new BffError('UPSTREAM_FAILED', { cause: error, upstreamStatus: 200 })
  }
  if (!(error instanceof HttpError)) {
    return new BffError('UPSTREAM_FAILED', { cause: error })
  }

  const options = { cause: error, upstreamStatus: error.status }
  if (isQuotaExceeded(error)) return new BffError('QUOTA_EXCEEDED', options)
  if (error.status === 401 || error.status === 403) {
    return new BffError('SERVICE_UNAVAILABLE', options)
  }
  if (error.status >= 400 && error.status < 500) {
    return new BffError('UPSTREAM_REJECTED', options)
  }
  return new BffError('UPSTREAM_FAILED', options)
}

export const searchBooks = async ({
  query,
  target,
  page,
  size,
}: BookSearchParams): Promise<KakaoBookSearch> => {
  const apiKey = process.env.KAKAO_REST_API_KEY
  if (!apiKey) throw new BffError('SERVICE_UNAVAILABLE')

  const params = new URLSearchParams({
    query,
    ...(target && { target }),
    page: String(page),
    size: String(size),
  })
  const body = await kakaoClient
    .get(`/v3/search/book?${params}`, { headers: { Authorization: `KakaoAK ${apiKey}` } })
    .catch((error: unknown) => {
      throw convertError(error)
    })

  const result = bookSearchSchema.safeParse(body)
  if (!result.success) {
    throw new BffError('UPSTREAM_FAILED', {
      cause: result.error,
      upstreamStatus: 200,
    })
  }
  return result.data
}
