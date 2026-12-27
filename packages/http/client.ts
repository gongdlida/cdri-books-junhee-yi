import { HttpError, NetworkError, ParseError, TimeoutError } from './errors'

type HttpClientConfig = {
  baseUrl: string
  /** 응답을 끝까지 받을 때까지 기다리는 시간 */
  timeoutMs: number
  headers?: HeadersInit
}

type GetOptions = Omit<RequestInit, 'method' | 'body'>

const joinUrl = (baseUrl: string, path: string) =>
  `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`

const mergeHeaders = (base?: HeadersInit, override?: HeadersInit) => {
  const headers = new Headers(base)
  new Headers(override).forEach((value, name) => headers.set(name, value))
  return headers
}

const parseBody = <T>(text: string): T => {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new ParseError('Response is not JSON', { cause: error })
  }
}

const parseErrorBody = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * 주소, 헤더, 제한 시간을 미리 정한 client를 만든다.
 * 요청이 실패하면 HttpError, ParseError, TimeoutError, NetworkError 중 하나를 던진다.
 */
export const createHttpClient = ({ baseUrl, timeoutMs, headers }: HttpClientConfig) => {
  const request = async <T>(
    path: string,
    { signal, ...init }: RequestInit,
  ): Promise<T> => {
    const timeout = AbortSignal.timeout(timeoutMs)

    try {
      const response = await fetch(joinUrl(baseUrl, path), {
        ...init,
        headers: mergeHeaders(headers, init.headers),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
      const text = await response.text()
      if (!response.ok) throw new HttpError(response.status, parseErrorBody(text))
      return parseBody<T>(text)
    } catch (error) {
      // 부른 쪽에서 취소한 것은 실패가 아니므로 그대로 넘긴다.
      if (signal?.aborted) throw error
      if (timeout.aborted) throw new TimeoutError('Request timed out', { cause: error })
      // fetch는 서버에 닿지 못하면 TypeError를 던진다.
      if (error instanceof TypeError) {
        throw new NetworkError('Network request failed', { cause: error })
      }
      throw error
    }
  }

  return {
    get: <T = unknown>(path: string, options: GetOptions = {}) =>
      request<T>(path, { ...options, method: 'GET' }),
  }
}
