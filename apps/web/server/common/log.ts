import 'server-only'

import { toBffError } from './error'

/** 주소의 검색어가 남지 않게 경로만 적는다. */
export const logFailure = (request: Request, error: unknown, startedAt: number) => {
  const { code, upstreamStatus } = toBffError(error)
  console.error(
    [
      new URL(request.url).pathname,
      `upstream=${upstreamStatus ?? '-'}`,
      `code=${code}`,
      `${Math.round(performance.now() - startedAt)}ms`,
    ].join(' '),
  )
}
