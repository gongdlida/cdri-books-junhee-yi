import { describe, expect, test } from 'vitest'

import { choosePage, parsePage } from '@/features/book/search/transform'
import {
  createKakaoBody,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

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
