import { expect, test } from 'vitest'

import { createFavorite } from '@/features/book/shared/transform'
import {
  BOOK_1,
  createDocument,
  createKakaoBody,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

test.each(['정상판매', '품절', '절판', '예약판매'])(
  '판매 상태가 %s인 책은 그 값을 그대로 내려준다',
  async (status) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), status }] }))
    const { body } = await requestBookList()
    expect(body.books).toStrictEqual([{ ...BOOK_1, saleStatus: status }])
  },
)

test.each([undefined, null, '', ' ', 3])(
  '판매 상태가 %j이면 정상판매로 내려준다',
  async (status) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), status }] }))
    const { body } = await requestBookList()
    expect(body.books).toStrictEqual([BOOK_1])
  },
)

test('품절된 책을 찜하면 판매 상태만 빼고 저장한다', () => {
  const { saleStatus, ...book } = { ...BOOK_1, saleStatus: '품절' }
  expect(createFavorite({ ...book, saleStatus }, 1000).book).toStrictEqual(book)
})
