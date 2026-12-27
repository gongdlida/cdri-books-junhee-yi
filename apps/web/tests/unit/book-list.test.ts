import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { GET } from '@/app/api/book/search/book-list/route'

const createDocument = (number: number) => ({
  title: `책 ${number}`,
  authors: ['저자'],
  url: `https://example.com/${number}`,
  contents: '화면에 쓰지 않는 값',
})

const createKakaoBody = ({
  total = 25,
  isEnd = false,
  documents = [createDocument(1)],
}: {
  total?: number
  isEnd?: boolean
  documents?: unknown[]
} = {}) => ({
  meta: { total_count: total, pageable_count: 10, is_end: isEnd },
  documents,
})

const kakao = vi.fn<typeof fetch>()

const mockKakao = (body: unknown, status = 200) =>
  kakao.mockResolvedValue(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )

const requestBookList = async (search = 'query=하루키&page=1') => {
  const response = await GET(
    new Request(`http://localhost/api/book/search/book-list?${search}`),
  )
  return { status: response.status, body: await response.json() }
}

let log = vi.spyOn(console, 'error')

beforeEach(() => {
  vi.stubGlobal('fetch', kakao)
  vi.stubEnv('KAKAO_REST_API_KEY', 'test-key')
  log = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  kakao.mockReset()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('책 목록', () => {
  test('화면에 필요한 값만 내려주고, Kakao에 10개씩 요청한다', async () => {
    mockKakao(createKakaoBody())

    expect(await requestBookList('query= 하루키 &page=2')).toEqual({
      status: 200,
      body: {
        totalCount: 25,
        lastPage: 3,
        books: [{ id: 'https://example.com/1', title: '책 1', authors: ['저자'] }],
      },
    })
    const [url, init] = kakao.mock.calls[0] ?? []
    expect(Object.fromEntries(new URL(String(url)).searchParams)).toEqual({
      query: '하루키',
      page: '2',
      size: '10',
    })
    expect(new Headers(init?.headers).get('Authorization')).toBe('KakaoAK test-key')
  })

  test('SEARCH-01-4 정보가 잘못된 책은 그 책만 빠진다', async () => {
    mockKakao(
      createKakaoBody({
        documents: [createDocument(1), { title: 3 }, null, createDocument(4)],
      }),
    )

    const { status, body } = await requestBookList()
    expect(status).toBe(200)
    expect(body.books.map(({ title }: { title: string }) => title)).toEqual([
      '책 1',
      '책 4',
    ])
  })

  test('SEARCH-18-6 받은 책의 정보가 모두 잘못됐으면 빈 목록이 아니라 502를 준다', async () => {
    mockKakao(createKakaoBody({ documents: [{ title: 3 }, null] }))
    expect(await requestBookList()).toMatchObject({
      status: 502,
      body: { code: 'UPSTREAM_FAILED' },
    })
  })

  test('결과가 없으면 빈 목록을 준다', async () => {
    mockKakao(createKakaoBody({ total: 0, isEnd: true, documents: [] }))
    expect(await requestBookList()).toEqual({
      status: 200,
      body: { totalCount: 0, lastPage: 1, books: [] },
    })
  })
})

describe('마지막 페이지', () => {
  test.each([
    { name: '총 건수를 10으로 나눠 올린다', total: 21, page: 1, lastPage: 3 },
    { name: 'SEARCH-03-6 50페이지를 넘지 않는다', total: 12345, page: 1, lastPage: 50 },
    {
      name: 'SEARCH-03-7 Kakao가 먼저 마지막이라고 알리면 그 페이지가 마지막이다',
      total: 25,
      page: 2,
      isEnd: true,
      lastPage: 2,
    },
    {
      name: '마지막을 넘긴 페이지에 책이 와도 계산한 값을 쓴다',
      total: 40,
      page: 50,
      isEnd: true,
      lastPage: 4,
    },
    {
      name: '마지막을 넘겨 책이 없으면 계산한 값을 쓴다',
      total: 40,
      page: 5,
      isEnd: true,
      documents: [],
      lastPage: 4,
    },
  ])('$name', async ({ total, page, isEnd, documents, lastPage }) => {
    mockKakao(createKakaoBody({ total, isEnd, documents }))
    const { body } = await requestBookList(`query=하루키&page=${page}`)
    expect(body).toMatchObject({ totalCount: total, lastPage })
  })
})

describe('실패', () => {
  test.each([
    'page=1',
    'query=%20&page=1',
    'query=책',
    'query=책&page=0',
    'query=책&page=51',
    'query=책&page=a',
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
      expected: [503, 'QUOTA_EXCEEDED'],
    },
    { status: 400, body: { code: -10, msg: 'limit' }, expected: [503, 'QUOTA_EXCEEDED'] },
    { status: 401, body: {}, expected: [503, 'SERVICE_UNAVAILABLE'] },
    { status: 403, body: {}, expected: [503, 'SERVICE_UNAVAILABLE'] },
    { status: 400, body: {}, expected: [400, 'UPSTREAM_REJECTED'] },
    { status: 500, body: {}, expected: [502, 'UPSTREAM_FAILED'] },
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

  test('SEARCH-18-8 Kakao가 3초 안에 답하지 않으면 504를 준다', async () => {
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
    expect(performance.now() - startedAt).toBeLessThan(3500)
  })

  test('로그에 검색어와 키를 남기지 않는다', async () => {
    mockKakao({}, 500)
    await requestBookList('query=비밀검색어&page=1')

    expect(log).toHaveBeenCalledOnce()
    expect(log.mock.calls[0]?.[0]).toMatch(
      /^\/api\/book\/search\/book-list upstream=500 code=UPSTREAM_FAILED \d+ms$/,
    )
  })
})
