import 'server-only'

import type { ErrorCode } from './contract'

type BffErrorOptions = ErrorOptions & {
  /** 외부 API가 답한 상태. 로그에만 남긴다 */
  upstreamStatus?: number
}

export class BffError extends Error {
  override name = 'BffError'
  readonly status: number
  readonly code: ErrorCode
  readonly upstreamStatus?: number

  constructor(
    status: number,
    code: ErrorCode,
    { upstreamStatus, ...options }: BffErrorOptions = {},
  ) {
    super(code, options)
    this.status = status
    this.code = code
    this.upstreamStatus = upstreamStatus
  }
}

/** 우리가 만든 오류가 아니면 내부 정보가 나가지 않게 500으로 바꾼다. */
export const convertToBffError = (error: unknown) =>
  error instanceof BffError
    ? error
    : new BffError(500, 'INTERNAL_ERROR', { cause: error })
