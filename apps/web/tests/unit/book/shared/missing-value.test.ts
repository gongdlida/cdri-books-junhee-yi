import { expect, test } from 'vitest'

import {
  BOOK_1,
  createDocument,
  createKakaoBody,
  log,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

test.each([
  ...['thumbnail', 'url'].flatMap((field) =>
    [undefined, null, '', ' ', 3, 'example.com/1', 'ftp://example.com/1'].map(
      (value) => ({ field, value, missing: { [field]: null } }),
    ),
  ),
  ...['title', 'publisher', 'contents'].flatMap((field) =>
    [undefined, null, '', ' ', 3].map((value) => ({
      field,
      value,
      missing: { [field]: null },
    })),
  ),
  ...[undefined, null, [], ['', ' '], '저자', ['저자', 3]].map((value) => ({
    field: 'authors',
    value,
    missing: { authors: [] },
  })),
  ...[undefined, null, 0, -1, '16000'].map((value) => ({
    field: 'price',
    value,
    missing: { price: null },
  })),
  ...[undefined, null, '14400'].map((value) => ({
    field: 'sale_price',
    value,
    missing: { salePrice: null },
  })),
])(
  '$field 값이 $value인 책은 빠지지 않고 없는 값($missing)으로 내려준다',
  async ({ field, value, missing }) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), [field]: value }] }))
    const { status, body } = await requestBookList()
    expect(status).toBe(200)
    expect(body.books).toEqual([{ ...BOOK_1, ...missing }])
    expect(log).not.toHaveBeenCalled()
  },
)

test('Kakao가 값이 없을 때 주는 모양 그대로 10권이 와도 10권을 모두 내려준다', async () => {
  const documents = Array.from({ length: 10 }, (_, index) => ({
    ...createDocument(index + 1),
    thumbnail: '',
    authors: [],
    contents: '',
    price: 0,
    sale_price: -1,
  }))
  mockKakao(createKakaoBody({ documents }))

  const { body } = await requestBookList()
  expect(body.books).toHaveLength(10)
  expect(body.books[0]).toEqual({
    ...BOOK_1,
    thumbnail: null,
    authors: [],
    contents: null,
    price: null,
    salePrice: -1,
  })
})

test('빈 이름이 섞인 저자는 빈 이름만 빼고 내려준다', async () => {
  const authors = ['저자', ' ', '', '옮긴이']
  mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), authors }] }))
  const { body } = await requestBookList()
  expect(body.books).toMatchObject([{ authors: ['저자', '옮긴이'] }])
})

test.each([{ value: {} }, { value: null }, { value: '책이 아닌 값' }, { value: 3 }])(
  '책 대신 $value 값이 와도 빠지지 않고 정보가 없는 책으로 내려준다',
  async ({ value }) => {
    mockKakao(createKakaoBody({ documents: [createDocument(1), value] }))
    const { status, body } = await requestBookList()
    expect(status).toBe(200)
    expect(body.books).toEqual([
      BOOK_1,
      {
        id: expect.stringMatching(/./),
        thumbnail: null,
        originalCover: null,
        title: null,
        authors: [],
        publisher: null,
        contents: null,
        price: null,
        salePrice: null,
        url: null,
        saleStatus: '정상판매',
      },
    ])
  },
)
