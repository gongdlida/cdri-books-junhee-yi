import 'server-only'

import type { ErrorCode, ErrorResponse } from '@/server/common/contract'
import { convertToBffError } from '@/server/common/error'

const MESSAGES: Record<ErrorCode, string> = {
  INVALID_REQUEST: '요청 값이 올바르지 않습니다.',
  QUOTA_EXCEEDED: '외부 API의 사용 한도를 넘었습니다.',
  SERVICE_UNAVAILABLE: '지금은 제공할 수 없습니다.',
  UPSTREAM_REJECTED: '외부 API가 요청을 거절했습니다.',
  UPSTREAM_FAILED: '외부 API가 올바르게 답하지 않았습니다.',
  UPSTREAM_TIMEOUT: '외부 API가 제때 답하지 않았습니다.',
  INTERNAL_ERROR: '요청을 처리하지 못했습니다.',
}

export const createErrorResponse = (error: unknown) => {
  const { status, code } = convertToBffError(error)
  const body: ErrorResponse = { code, message: MESSAGES[code] }
  return Response.json(body, { status })
}
