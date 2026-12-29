import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { GET } from '@/app/api/book/search/book-list/route'

const createDocument = (number: number) => ({
  title: `책 ${number}`,
  authors: ['저자'],
  contents: '책 소개',
  isbn: `897275${1000 + number} 978897275${1000 + number}`,
  thumbnail: `https://example.com/${number}.jpg`,
  price: 16000,
  sale_price: 14400,
  url: `https://example.com/${number}`,
  publisher: '출판사',
  datetime: '화면에 쓰지 않는 값',
})

/** `createDocument(1)`을 화면에 내려주는 모양 */
const BOOK_1 = {
  id: '9788972751001',
  thumbnail: 'https://example.com/1.jpg',
  originalCover: null,
  title: '책 1',
  authors: ['저자'],
  publisher: '출판사',
  contents: '책 소개',
  price: 16000,
  salePrice: 14400,
  url: 'https://example.com/1',
}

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
let warn = vi.spyOn(console, 'warn')

beforeEach(() => {
  vi.stubGlobal('fetch', kakao)
  vi.stubEnv('KAKAO_REST_API_KEY', 'test-key')
  log = vi.spyOn(console, 'error').mockImplementation(() => {})
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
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
      body: { totalCount: 25, lastPage: 3, books: [BOOK_1] },
    })
    const [url, init] = kakao.mock.calls[0] ?? []
    expect(Object.fromEntries(new URL(String(url)).searchParams)).toEqual({
      query: '하루키',
      page: '2',
      size: '10',
    })
    expect(new Headers(init?.headers).get('Authorization')).toBe('KakaoAK test-key')
  })

  test.each(['title', 'person', 'publisher'])(
    '검색 조건 %s를 Kakao에 그대로 보낸다',
    async (target) => {
      mockKakao(createKakaoBody())
      const { status } = await requestBookList(`query=하루키&target=${target}&page=1`)
      expect(status).toBe(200)
      const url = new URL(String(kakao.mock.calls[0]?.[0]))
      expect(url.searchParams.get('target')).toBe(target)
    },
  )

  test.each([
    { name: 'ISBN이 둘 다 있으면 ISBN13', isbn: '8972751001 9788972751001' },
    { name: 'ISBN13이 먼저 와도 ISBN13', isbn: '9788972751001 8972751001' },
    { name: 'ISBN10만 있으면 ISBN10', isbn: '897275100X', id: '897275100X' },
    { name: 'ISBN이 비어 있으면 도서 링크', isbn: '', id: 'https://example.com/1' },
    { name: 'ISBN이 없으면 도서 링크', isbn: undefined, id: 'https://example.com/1' },
  ])('같은 책의 기준은 $name이다', async ({ isbn, id = '9788972751001' }) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), isbn }] }))
    const { body } = await requestBookList()
    expect(body.books).toMatchObject([{ id }])
  })

  const ORIGINAL = 't1.daumcdn.net/lbook/image/1?timestamp=20260101'

  test.each([
    {
      name: 'http면 https로 바꿔',
      fname: `http://${ORIGINAL}`,
      cover: `https://${ORIGINAL}`,
    },
    {
      name: 'https면 그대로',
      fname: `https://${ORIGINAL}`,
      cover: `https://${ORIGINAL}`,
    },
    { name: '없으면 null로', fname: undefined, cover: null },
    { name: '비어 있으면 null로', fname: '', cover: null },
    { name: '주소가 아니면 null로', fname: 'lbook/image/1', cover: null },
    { name: 'http나 https가 아니면 null로', fname: `ftp://${ORIGINAL}`, cover: null },
  ])('원본 표지의 주소가 $name 내려준다', async ({ fname, cover }) => {
    const query = fname === undefined ? '' : `?fname=${encodeURIComponent(fname)}`
    const thumbnail = `https://search1.kakaocdn.net/thumb/R120x174.q85/${query}`
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), thumbnail }] }))
    const { body } = await requestBookList()
    expect(body.books).toMatchObject([{ thumbnail, originalCover: cover }])
  })

  test.each([
    ...['title', 'publisher'].flatMap((field) =>
      [undefined, null, '', ' ', 3].map((value) => ({ field, value })),
    ),
    ...[undefined, null, '', ' ', 3, 'example.com/1', 'ftp://example.com/1'].map(
      (value) => ({ field: 'url', value }),
    ),
  ])('COMMON-18-6 $field 값이 $value인 책은 그 책만 빠진다', async ({ field, value }) => {
    mockKakao(
      createKakaoBody({
        documents: [
          createDocument(1),
          { ...createDocument(2), [field]: value },
          createDocument(3),
        ],
      }),
    )

    const { status, body } = await requestBookList()
    expect(status).toBe(200)
    expect(body.totalCount).toBe(25)
    expect(body.books).toMatchObject([{ title: '책 1' }, { title: '책 3' }])
  })

  test.each([
    ...[undefined, null, '', ' ', 3, 'example.com/1', 'ftp://example.com/1'].map(
      (value) => ({ field: 'thumbnail', value, missing: { thumbnail: null } }),
    ),
    ...[undefined, null, [], ['', ' '], '저자', ['저자', 3]].map((value) => ({
      field: 'authors',
      value,
      missing: { authors: [] },
    })),
    ...[undefined, null, '', ' ', 3].map((value) => ({
      field: 'contents',
      value,
      missing: { contents: null },
    })),
    ...[undefined, null, 0, -1, '16000'].map((value) => ({
      field: 'price',
      value,
      missing: { price: null },
    })),
    ...[undefined, null, '14400'].map((value) => ({
      field: 'sale_price',
      value,
      missing: { salePrice: null },
    })),
  ])(
    'COMMON-18-5 $field 값이 $value인 책은 빠지지 않고 없는 값($missing)으로 내려주며, 아무것도 남기지 않는다',
    async ({ field, value, missing }) => {
      mockKakao(
        createKakaoBody({ documents: [{ ...createDocument(1), [field]: value }] }),
      )
      const { status, body } = await requestBookList()
      expect(status).toBe(200)
      expect(body.books).toEqual([{ ...BOOK_1, ...missing }])
      expect(warn).not.toHaveBeenCalled()
      expect(log).not.toHaveBeenCalled()
    },
  )

  test('Kakao가 값이 없을 때 주는 모양 그대로 10권이 와도 10권을 모두 내려준다', async () => {
    const documents = Array.from({ length: 10 }, (_, index) => ({
      ...createDocument(index + 1),
      thumbnail: '',
      authors: [],
      contents: '',
      price: 0,
      sale_price: -1,
    }))
    mockKakao(createKakaoBody({ documents }))

    const { body } = await requestBookList()
    expect(body.books).toHaveLength(10)
    expect(body.books[0]).toEqual({
      ...BOOK_1,
      thumbnail: null,
      authors: [],
      contents: null,
      price: null,
      salePrice: -1,
    })
    expect(warn).not.toHaveBeenCalled()
  })

  test('빈 이름이 섞인 저자는 빈 이름만 빼고 내려준다', async () => {
    const authors = ['저자', ' ', '', '옮긴이']
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), authors }] }))
    const { body } = await requestBookList()
    expect(body.books).toMatchObject([{ authors: ['저자', '옮긴이'] }])
  })

  test('받은 책의 정보가 모두 잘못됐으면 빈 목록이 아니라 502를 준다', async () => {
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

describe('뺀 책의 로그', () => {
  /** 한 줄에 적힌 기록을 읽는다. */
  const readDropped = () => {
    expect(warn).toHaveBeenCalledOnce()
    const line = String(warn.mock.calls[0]?.[0])
    expect(line).not.toContain('\n')
    expect(line).not.toContain('test-key')
    const [, summary, json = ''] = /^(.*?) (\{.*)$/.exec(line) ?? []
    return { summary, ...JSON.parse(json) }
  }

  test('COMMON-18-3 책이 빠지면 검색어, isbn, 항목 이름, 원본 값, 사유를 한 줄로 남기고 API 키는 남기지 않는다', async () => {
    mockKakao(
      createKakaoBody({
        documents: [
          createDocument(1),
          // 없어도 책을 빼지 않는 정가와 책 소개는 적지 않는다.
          {
            ...createDocument(2),
            title: '\n',
            url: 'example.com/2',
            price: 0,
            contents: '',
          },
          { ...createDocument(3), isbn: ' ', url: 3 },
          { ...createDocument(4), publisher: ' ' },
          '책이 아닌 값',
        ],
      }),
    )

    const { body } = await requestBookList('query=하루키&page=1')
    expect(body.books).toHaveLength(1)
    const reason = expect.stringMatching(/./)
    expect(readDropped()).toEqual({
      summary: 'kakao upstream=200 dropped=4',
      query: '하루키',
      dropped: [
        {
          title: '\n',
          isbn: '8972751002 9788972751002',
          issues: [
            { field: 'title', value: '\n', reason },
            { field: 'url', value: 'example.com/2', reason },
          ],
        },
        {
          title: '책 3',
          isbn: ' ',
          issues: [{ field: 'url', value: 3, reason }],
        },
        {
          title: '책 4',
          isbn: '8972751004 9788972751004',
          issues: [{ field: 'publisher', value: ' ', reason }],
        },
        { issues: [{ field: '', value: '책이 아닌 값', reason }] },
      ],
    })
    expect(log).not.toHaveBeenCalled()
  })

  test('COMMON-18-4 책이 빠지면 그 책의 제목을 남기고, 제목이 없거나 잘못된 책도 isbn을 남긴다', async () => {
    mockKakao(
      createKakaoBody({
        documents: [
          createDocument(1),
          { ...createDocument(2), publisher: '' },
          { ...createDocument(3), title: undefined },
          { ...createDocument(4), title: 3 },
        ],
      }),
    )

    await requestBookList()
    const { dropped } = readDropped()
    expect(dropped).toMatchObject([
      { title: '책 2', isbn: '8972751002 9788972751002' },
      { isbn: '8972751003 9788972751003' },
      { title: 3, isbn: '8972751004 9788972751004' },
    ])
    expect(dropped[1]).not.toHaveProperty('title')
  })

  test('모두 빠지면 뺀 기록과 실패 로그를 함께 남기고, 실패 로그에는 검색어와 받은 값을 적지 않는다', async () => {
    mockKakao(createKakaoBody({ documents: [{ title: '비밀제목' }] }))

    expect(await requestBookList('query=비밀검색어&page=1')).toMatchObject({
      status: 502,
      body: { code: 'UPSTREAM_FAILED' },
    })
    expect(readDropped()).toMatchObject({ query: '비밀검색어' })
    expect(log).toHaveBeenCalledOnce()
    expect(String(log.mock.calls[0]?.[0])).not.toMatch(/비밀|test-key/)
  })
})

describe('마지막 페이지', () => {
  test.each([
    { name: '총 건수를 10으로 나눠 올린다', total: 21, page: 1, lastPage: 3 },
    { name: '50페이지를 넘지 않는다', total: 12345, page: 1, lastPage: 50 },
    {
      name: 'Kakao가 먼저 마지막이라고 알리면 그 페이지가 마지막이다',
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
})
