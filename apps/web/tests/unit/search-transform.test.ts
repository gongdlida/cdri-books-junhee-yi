import { HttpError, NetworkError, ParseError, TimeoutError } from '@repo/http'
import { expect, test } from 'vitest'

import {
  choosePage,
  classifyFailure,
  createSearchAddress,
  parsePage,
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

const book = {
  id: '1',
  thumbnail: 'https://example.com/1.jpg',
  originalCover: null,
  title: '책',
  authors: ['저자'],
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
