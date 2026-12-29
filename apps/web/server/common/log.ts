import 'server-only'

import { convertToBffError } from '@/server/common/error'

/** 메시지를 먼저 뺀다. 여러 줄이면 메시지에도 `at`으로 시작하는 줄이 있을 수 있다. */
const getCodeLocations = ({ stack = '', message }: Error) => {
  const start = stack.indexOf(message)
  if (start === -1) return []
  return stack
    .slice(start + message.length)
    .split('\n')
    .filter((line) => /^\s+at /.test(line))
}

/** 주소의 검색어가 남지 않게 경로만 적는다. 원본 에러의 메시지에도 검색어와 키가 있을 수 있어 적지 않는다. */
export const logFailure = (request: Request, error: unknown, startedAt: number) => {
  const { code, upstreamStatus, cause } = convertToBffError(error)
  const original = cause instanceof Error ? cause : undefined
  const summary = [
    new URL(request.url).pathname,
    `upstream=${upstreamStatus ?? '-'}`,
    `code=${code}`,
    `cause=${original?.name ?? '-'}`,
    `${Math.round(performance.now() - startedAt)}ms`,
  ].join(' ')
  const locations =
    code === 'INTERNAL_ERROR' && original ? getCodeLocations(original) : []

  console.error([summary, ...locations].join('\n'))
}

/** 실패한 요청의 로그와 달리 검색어와 받은 값을 적는다. JSON이라 값에 줄바꿈이 있어도 한 줄이다. (COMMON-18) */
export const logDropped = (upstream: string, query: string, dropped: unknown[]) => {
  console.warn(
    `${upstream} upstream=200 dropped=${dropped.length} ${JSON.stringify({ query, dropped })}`,
  )
}
