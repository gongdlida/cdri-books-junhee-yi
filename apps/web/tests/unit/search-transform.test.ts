import { expect, test } from 'vitest'

import {
  choosePage,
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

test('1페이지는 주소에 적지 않고, 특수 문자가 있어도 검색어가 그대로 남는다', () => {
  expect(createSearchAddress({ query: '하루키', page: 1 })).not.toContain('page')

  const address = createSearchAddress({ query: 'C++ & 100%', page: 3 })
  const params = new URL(address, 'http://localhost').searchParams
  expect(Object.fromEntries(params)).toEqual({ query: 'C++ & 100%', page: '3' })
})

const book = { id: '1', title: '책', authors: [] }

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
