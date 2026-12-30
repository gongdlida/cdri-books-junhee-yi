import { afterEach, expect, test, vi } from 'vitest'

import { createRoute } from '@/server/common/route'

afterEach(() => {
  vi.restoreAllMocks()
})

test('예상하지 못한 오류는 500을 주고, 메시지 없이 종류와 코드 위치만 로그에 남긴다', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const GET = createRoute(async () => {
    throw new TypeError('비밀검색어\ntest-key\n    at 비밀검색어 (test-key:1:1)')
  })

  const response = await GET(new Request('http://localhost/api/test?query=비밀검색어'))
  const body = await response.json()

  expect(response.status).toBe(500)
  expect(body).toEqual({
    code: 'INTERNAL_ERROR',
    message: '요청을 처리하지 못했습니다.',
  })
  expect(log).toHaveBeenCalledOnce()
  expect(log.mock.calls[0]).toHaveLength(1)
  const written = String(log.mock.calls[0]?.[0])
  expect(written).toMatch(
    /^\/api\/test upstream=- code=INTERNAL_ERROR cause=TypeError \d+ms\n\s+at .*route\.test\.ts:\d+:\d+/,
  )
  expect(written).not.toMatch(/비밀검색어|test-key/)
})
