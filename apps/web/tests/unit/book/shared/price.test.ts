import { expect, test } from 'vitest'

import { getPrices } from '@/features/book/shared/transform'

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
