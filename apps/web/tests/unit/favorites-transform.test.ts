import { expect, test } from 'vitest'

import { createFavoritePage } from '@/features/book/favorites/transform'
import { createFavorite, parsePageNumber } from '@/features/book/shared/transform'

/** 1번부터 차례로 찜한 목록을 만든다. */
const createFavorites = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const id = String(index + 1)
    return createFavorite(
      {
        id,
        thumbnail: 'https://example.com/1.jpg',
        originalCover: null,
        title: `책 ${id}`,
        authors: ['저자'],
        publisher: '출판사',
        contents: '책 소개',
        price: 10000,
        salePrice: null,
        url: 'https://example.com/1',
      },
      index + 1,
    )
  })

const readPage = (count: number, requestedPage: number) => {
  const { books, ...rest } = createFavoritePage(createFavorites(count), requestedPage)
  return { ...rest, ids: books.map(({ id }) => id) }
}

test('나중에 찜한 책부터 10권씩 나누고, 총 건수는 전체 권수다', () => {
  expect(readPage(11, 1)).toEqual({
    totalCount: 11,
    lastPage: 2,
    page: 1,
    ids: ['11', '10', '9', '8', '7', '6', '5', '4', '3', '2'],
  })
  expect(readPage(11, 2)).toEqual({ totalCount: 11, lastPage: 2, page: 2, ids: ['1'] })
})

test('받은 순서와 상관없이 찜한 시각으로 늘어놓고, 받은 목록은 바뀌지 않는다', () => {
  const [first, second, third] = createFavorites(3)
  const favorites = [first, third, second]
  expect(createFavoritePage(favorites, 1).books.map(({ id }) => id)).toEqual([
    '3',
    '2',
    '1',
  ])
  expect(favorites).toEqual([first, third, second])
})

test.each([
  { count: 0, requested: 3, page: 1, lastPage: 1 },
  { count: 10, requested: 2, page: 1, lastPage: 1 },
  { count: 21, requested: 99, page: 3, lastPage: 3 },
  // 검색과 달리 50페이지 제한이 없다.
  { count: 511, requested: 52, page: 52, lastPage: 52 },
])(
  '$count권에서 $requested페이지를 요청하면 $page페이지를 준다',
  ({ count, requested, page, lastPage }) => {
    expect(readPage(count, requested)).toMatchObject({ page, lastPage })
  },
)

test.each([
  { value: null, expected: 1 },
  { value: '', expected: 1 },
  { value: '0', expected: 1 },
  { value: '-1', expected: 1 },
  { value: '1.5', expected: 1 },
  { value: '글자', expected: 1 },
  { value: '2', expected: 2 },
  { value: '99', expected: 99 },
])('주소의 페이지 번호가 $value이면 $expected로 읽는다', ({ value, expected }) => {
  expect(parsePageNumber(value)).toBe(expected)
})
