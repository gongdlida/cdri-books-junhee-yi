import { afterEach, beforeEach, vi } from 'vitest'

import { GET } from '@/app/api/book/search/book-list/route'

export const createDocument = (number: number) => ({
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
export const BOOK_1 = {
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

export const createKakaoBody = ({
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

export const kakao = vi.fn<typeof fetch>()

export const mockKakao = (body: unknown, status = 200) =>
  kakao.mockResolvedValue(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )

export const requestBookList = async (search = 'query=하루키&page=1') => {
  const response = await GET(
    new Request(`http://localhost/api/book/search/book-list?${search}`),
  )
  return { status: response.status, body: await response.json() }
}

export const log = vi.fn()
export const warn = vi.fn()

export const setUpBff = () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', kakao)
    vi.stubEnv('KAKAO_REST_API_KEY', 'test-key')
    vi.spyOn(console, 'error').mockImplementation(log)
    vi.spyOn(console, 'warn').mockImplementation(warn)
  })

  afterEach(() => {
    for (const mock of [kakao, log, warn]) mock.mockReset()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })
}
