import 'server-only'

import type { ErrorCode } from '@/server/common/contract'

/** UPSTREAM_REJECTED는 외부 API가 답한 4xx를 그대로 주므로 여기에 없다. */
const ERROR_STATUS = {
  INVALID_REQUEST: 400,
  QUOTA_EXCEEDED: 503,
  SERVICE_UNAVAILABLE: 503,
  UPSTREAM_FAILED: 502,
  UPSTREAM_TIMEOUT: 504,
  INTERNAL_ERROR: 500,
} satisfies Record<Exclude<ErrorCode, 'UPSTREAM_REJECTED'>, number>

/** upstreamStatus는 외부 API가 답한 상태다. */
type BffErrorArgs =
  | [
      code: keyof typeof ERROR_STATUS,
      options?: ErrorOptions & { upstreamStatus?: number },
    ]
  | [code: 'UPSTREAM_REJECTED', options: ErrorOptions & { upstreamStatus: number }]

export class BffError extends Error {
  override name = 'BffError'
  readonly status: number
  readonly code: ErrorCode
  readonly upstreamStatus?: number

  constructor(...[code, options]: BffErrorArgs) {
    super(code, options)
    this.status =
      code === 'UPSTREAM_REJECTED' ? options.upstreamStatus : ERROR_STATUS[code]
    this.code = code
    this.upstreamStatus = options?.upstreamStatus
  }
}

/** 우리가 만든 오류가 아니면 내부 정보가 나가지 않게 500으로 바꾼다. */
export const convertToBffError = (error: unknown) =>
  error instanceof BffError ? error : new BffError('INTERNAL_ERROR', { cause: error })
