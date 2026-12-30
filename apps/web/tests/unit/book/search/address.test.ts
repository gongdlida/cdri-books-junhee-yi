import { expect, test } from 'vitest'

import {
  createSearchAddress,
  isSameSearch,
  parseSearchCondition,
} from '@/features/book/search/transform'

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
