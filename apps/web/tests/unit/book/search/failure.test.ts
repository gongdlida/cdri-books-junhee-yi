import { HttpError, NetworkError, ParseError, TimeoutError } from '@repo/http'
import { expect, test, vi } from 'vitest'

import { classifyFailure } from '@/features/book/search/transform'
import {
  createKakaoBody,
  kakao,
  log,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

test.each([
  [new NetworkError(), 'offline'],
  [new HttpError(503, { code: 'QUOTA_EXCEEDED' }), 'unavailable'],
  [new HttpError(503, { code: 'SERVICE_UNAVAILABLE' }), 'unavailable'],
  [new HttpError(503, '<html>'), 'failed'],
  [new HttpError(502, { code: 'UPSTREAM_FAILED' }), 'failed'],
  [new HttpError(400, { code: 'INVALID_REQUEST' }), 'failed'],
  [new TimeoutError(), 'failed'],
  [new ParseError(), 'failed'],
])('%s는 %s로 나눈다', (error, expected) => {
  expect(classifyFailure(error)).toBe(expected)
})

test.each([
  'page=1',
  'query=%20&page=1',
  'query=책',
  'query=책&page=0',
  'query=책&page=51',
  'query=책&page=a',
  'query=책&target=isbn&page=1',
  'query=책&target=&page=1',
])('요청 값이 잘못되면(%s) Kakao를 부르지 않고 400을 준다', async (search) => {
  expect(await requestBookList(search)).toMatchObject({
    status: 400,
    body: { code: 'INVALID_REQUEST' },
  })
  expect(kakao).not.toHaveBeenCalled()
})

test.each([
  { status: 429, body: {}, expected: [503, 'QUOTA_EXCEEDED'] },
  {
    status: 400,
    body: { errorType: 'RequestThrottled' },
    expected: [400, 'UPSTREAM_REJECTED'],
  },
  { status: 400, body: { code: -10, msg: 'limit' }, expected: [503, 'QUOTA_EXCEEDED'] },
  { status: 401, body: {}, expected: [503, 'SERVICE_UNAVAILABLE'] },
  { status: 403, body: {}, expected: [503, 'SERVICE_UNAVAILABLE'] },
  { status: 400, body: {}, expected: [400, 'UPSTREAM_REJECTED'] },
  { status: 404, body: {}, expected: [404, 'UPSTREAM_REJECTED'] },
  { status: 500, body: {}, expected: [502, 'UPSTREAM_FAILED'] },
  // Kakao가 200으로 답해도 JSON이 아니거나 총 건수와 책 목록이 없으면,
  // 화면이 결과 없음으로 잘못 보여줄 수 있어 502로 바꾼다.
  { status: 200, body: '<html>', expected: [502, 'UPSTREAM_FAILED'] },
  { status: 200, body: {}, expected: [502, 'UPSTREAM_FAILED'] },
])('Kakao가 $status $body 로 답하면 $expected', async ({ status, body, expected }) => {
  mockKakao(body, status)
  const response = await requestBookList()
  expect([response.status, response.body.code]).toEqual(expected)
  expect(Object.keys(response.body)).toEqual(['code', 'message'])
})

test('API 키가 없으면 Kakao를 부르지 않고 503을 준다', async () => {
  vi.stubEnv('KAKAO_REST_API_KEY', '')
  expect(await requestBookList()).toMatchObject({
    status: 503,
    body: { code: 'SERVICE_UNAVAILABLE' },
  })
  expect(kakao).not.toHaveBeenCalled()
})

test('Kakao가 3초 안에 답하지 않으면 504를 준다', async () => {
  kakao.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      }),
  )
  const startedAt = performance.now()
  expect(await requestBookList()).toMatchObject({
    status: 504,
    body: { code: 'UPSTREAM_TIMEOUT' },
  })
  const elapsed = performance.now() - startedAt
  expect(elapsed).toBeGreaterThan(2900)
  expect(elapsed).toBeLessThan(3500)
})

test('Kakao에 닿지 못하면 502를 준다', async () => {
  kakao.mockRejectedValue(new TypeError('fetch failed'))
  expect(await requestBookList()).toMatchObject({
    status: 502,
    body: { code: 'UPSTREAM_FAILED' },
  })
  expect(log.mock.calls[0]?.[0]).toContain(' upstream=- code=UPSTREAM_FAILED ')
})

test.each([
  {
    name: '오류',
    status: 500,
    body: { message: '비밀검색어 test-key' },
    cause: 'HttpError',
  },
  {
    name: 'JSON이 아닌 내용',
    status: 200,
    body: '<html>비밀검색어 test-key</html>',
    cause: 'ParseError',
  },
  {
    name: '형식이 다른 내용',
    status: 200,
    body: { message: '비밀검색어 test-key' },
    cause: 'ZodError',
  },
  {
    name: '모두 잘못된 책',
    status: 200,
    body: createKakaoBody({ documents: [{ contents: '비밀검색어 test-key' }] }),
    cause: '-',
  },
])(
  'Kakao가 $status 상태로 $name을 답하면 그 상태와 원인($cause)을 로그에 남기고, 로그와 응답에 검색어와 키를 담지 않는다',
  async ({ status, body, cause }) => {
    mockKakao(body, status)
    const response = await requestBookList('query=비밀검색어&page=1')

    expect(log).toHaveBeenCalledOnce()
    expect(log.mock.calls[0]).toEqual([
      expect.stringMatching(
        new RegExp(
          `^/api/book/search/book-list upstream=${status} code=UPSTREAM_FAILED cause=${cause} \\d+ms$`,
        ),
      ),
    ])
    expect(response.body).toEqual({
      code: 'UPSTREAM_FAILED',
      message: '외부 API가 올바르게 답하지 않았습니다.',
    })
  },
)
