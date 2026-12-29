import { expect, test } from 'vitest'

import {
  createFavorite,
  createSaveFailureMessage,
  getPrices,
  replaceFavorite,
} from '@/features/book/shared/transform'

const book = {
  id: '9788937460012',
  thumbnail: 'https://example.com/1.jpg',
  originalCover: 'https://example.com/original/1.jpg',
  title: '책',
  authors: ['저자'],
  publisher: '출판사',
  contents: '책 소개',
  price: 10000,
  salePrice: 9000,
  url: 'https://example.com/1',
}

const first = createFavorite({ ...book, id: '1' }, 1)
const second = createFavorite({ ...book, id: '2' }, 1)

test('책을 찜하면 찜한 시점의 책 정보와 시각이 그대로 남는다', () => {
  expect(createFavorite(book, 1000)).toEqual({
    userId: 'guest',
    bookKey: '9788937460012',
    book,
    favoritedAt: 1000,
  })
})

test('찜한 책을 목록에 더하고, 다른 책은 그대로 둔다', () => {
  expect(replaceFavorite([first], '2', second)).toEqual([first, second])
})

test('이미 있는 책을 찜하면 두 번 들어가지 않고 새것으로 바뀐다', () => {
  const again = { ...first, favoritedAt: 2 }
  expect(replaceFavorite([first, second], '1', again)).toEqual([second, again])
})

test('찜을 해제하면 그 책만 빠지고, 받은 목록은 바뀌지 않는다', () => {
  const favorites = [first, second]
  expect(replaceFavorite(favorites, '1', null)).toEqual([second])
  expect(favorites).toEqual([first, second])
})

test('찜하지 않은 책을 해제하면 목록이 그대로다', () => {
  expect(replaceFavorite([first], '2', null)).toEqual([first])
})

test('저장하지 못했을 때의 문구에 책 제목이 있고, 찜과 해제를 구분한다', () => {
  expect(createSaveFailureMessage('책 제목', true)).toBe("'책 제목' 책을 찜하지 못했어요")
  expect(createSaveFailureMessage('책 제목', false)).toBe(
    "'책 제목'의 찜을 해제하지 못했어요",
  )
})

test.each([
  {
    name: '정가가 없으면 할인가가 있어도 가격이 없는 책이다',
    price: null,
    salePrice: 9000,
  },
  {
    name: '정가와 할인가가 모두 없으면 가격이 없는 책이다',
    price: null,
    salePrice: null,
  },
])('$name', ({ price, salePrice }) => {
  expect(getPrices({ price, salePrice })).toBeNull()
})

test.each([
  { name: '정가보다 싸면 할인가가 있다', salePrice: 9000, expected: 9000 },
  { name: '없으면 할인가가 없다', salePrice: null, expected: null },
  { name: '0이면 할인가가 없다', salePrice: 0, expected: null },
  { name: '0보다 작으면 할인가가 없다', salePrice: -1, expected: null },
  { name: '정가와 같으면 할인가가 없다', salePrice: 10000, expected: null },
  { name: '정가보다 비싸면 할인가가 없다', salePrice: 10001, expected: null },
])('정가가 10000원일 때 할인가가 $name', ({ salePrice, expected }) => {
  expect(getPrices({ price: 10000, salePrice })).toEqual({
    price: 10000,
    salePrice: expected,
  })
})
