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

test.each(['품절', '절판'])('판매 상태가 %s인 책은 그 값을 내려준다', async (status) => {
  mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), status }] }))
  const { body } = await requestBookList()
  expect(body.books).toStrictEqual([{ ...BOOK_1, saleStatus: status }])
})

test.each([undefined, null, '', '정상판매', '일시품절', 3])(
  '판매 상태가 %s인 책은 판매 상태 없이 내려준다',
  async (status) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), status }] }))
    const { body } = await requestBookList()
    expect(body.books).toStrictEqual([BOOK_1])
  },
)

test('품절된 책을 찜하면 판매 상태만 빼고 저장한다', () => {
  const { book } = createFavorite({ ...BOOK_1, saleStatus: '품절' }, 1000)
  expect(book).toStrictEqual(BOOK_1)
})
