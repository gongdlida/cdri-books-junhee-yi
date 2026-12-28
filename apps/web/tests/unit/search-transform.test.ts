import { HttpError, NetworkError, ParseError, TimeoutError } from '@repo/http'
import { expect, test } from 'vitest'

import {
  choosePage,
  classifyFailure,
  createSearchAddress,
  isSameSearch,
  parsePage,
  parseSearchCondition,
} from '@/features/book/search/transform'

test.each([
  [null, 1],
  ['', 1],
  ['0', 1],
  ['-3', 1],
  ['abc', 1],
  ['2.5', 1],
  ['7', 7],
  ['99', 50],
])('주소의 페이지 번호 %s는 %i페이지로 요청한다', (value, expected) => {
  expect(parsePage(value)).toBe(expected)
})

test.each([1, 3])(
  '%i페이지를 주소에 적고, 특수 문자가 있어도 검색어가 그대로 남는다',
  (page) => {
    const address = createSearchAddress({ query: 'C++ & 100%', page })
    const params = new URL(address, 'http://localhost').searchParams
    expect(Object.fromEntries(params)).toEqual({
      query: 'C++ & 100%',
      page: String(page),
    })
  },
)

test.each(['title', 'person', 'publisher'] as const)(
  '검색 조건 %s를 주소에 적고 그대로 읽는다',
  (target) => {
    const condition = { query: '하루키', target, page: 2 }
    const { search } = new URL(createSearchAddress(condition), 'http://localhost')
    expect(search).toContain(`target=${target}`)
    expect(parseSearchCondition(new URLSearchParams(search))).toEqual(condition)
  },
)

test.each(['', '&target=', '&target=isbn', '&target=Title'])(
  '주소의 검색 조건이 없거나 잘못되면(%s) 전체 검색으로 읽는다',
  (target) => {
    const searchParams = new URLSearchParams(`query=하루키${target}`)
    expect(parseSearchCondition(searchParams).target).toBeUndefined()
  },
)

test('검색어와 검색 조건이 모두 같아야 같은 검색이다', () => {
  const search = { query: '하루키', target: 'title', page: 1 } as const
  expect(isSameSearch(search, { ...search, page: 2 })).toBe(true)
  expect(isSameSearch(search, { ...search, query: '김영하' })).toBe(false)
  expect(isSameSearch(search, { ...search, target: 'person' })).toBe(false)
  expect(isSameSearch(search, { ...search, target: undefined })).toBe(false)
})

const book = {
  id: '1',
  thumbnail: 'https://example.com/1.jpg',
  originalCover: null,
  title: '책',
  authors: ['저자'],
  publisher: '출판사',
  contents: '책 소개',
  price: 10000,
  salePrice: null,
  url: 'https://example.com/1',
}

test.each([
  { page: 2, lastPage: 4, books: [book], expected: 2 },
  { page: 50, lastPage: 4, books: [], expected: 4 },
  { page: 4, lastPage: 4, books: [], expected: 1 },
  { page: 1, lastPage: 1, books: [], expected: 1 },
])(
  '$page페이지를 요청했고 마지막이 $lastPage페이지면 $expected페이지를 보여준다',
  ({ expected, page, ...result }) => {
    expect(choosePage(page, { totalCount: 40, ...result })).toBe(expected)
  },
)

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
