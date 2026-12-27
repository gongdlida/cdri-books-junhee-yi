import { expect, test } from 'vitest'

import { createSearchAddress, parsePage } from '@/features/book/search/transform'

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
