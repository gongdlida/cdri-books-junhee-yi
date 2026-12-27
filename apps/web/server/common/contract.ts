import 'server-only'

export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'QUOTA_EXCEEDED'
  | 'SERVICE_UNAVAILABLE'
  | 'UPSTREAM_REJECTED'
  | 'UPSTREAM_FAILED'
  | 'UPSTREAM_TIMEOUT'
  | 'INTERNAL_ERROR'

export type ErrorResponse = {
  code: ErrorCode
  message: string
}
