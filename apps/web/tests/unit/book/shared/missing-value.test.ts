import { describe, expect, test } from 'vitest'

import {
  BOOK_1,
  createDocument,
  createKakaoBody,
  log,
  mockKakao,
  requestBookList,
  setUpBff,
  warn,
} from '@/tests/unit/book/helper'

setUpBff()

test.each([
  ...['title', 'publisher'].flatMap((field) =>
    [undefined, null, '', ' ', 3].map((value) => ({ field, value })),
  ),
  ...[undefined, null, '', ' ', 3, 'example.com/1', 'ftp://example.com/1'].map(
    (value) => ({ field: 'url', value }),
  ),
])('COMMON-18-6 $field 값이 $value인 책은 그 책만 빠진다', async ({ field, value }) => {
  mockKakao(
    createKakaoBody({
      documents: [
        createDocument(1),
        { ...createDocument(2), [field]: value },
        createDocument(3),
      ],
    }),
  )

  const { status, body } = await requestBookList()
  expect(status).toBe(200)
  expect(body.totalCount).toBe(25)
  expect(body.books).toMatchObject([{ title: '책 1' }, { title: '책 3' }])
})

test.each([
  ...[undefined, null, '', ' ', 3, 'example.com/1', 'ftp://example.com/1'].map(
    (value) => ({ field: 'thumbnail', value, missing: { thumbnail: null } }),
  ),
  ...[undefined, null, [], ['', ' '], '저자', ['저자', 3]].map((value) => ({
    field: 'authors',
    value,
    missing: { authors: [] },
  })),
  ...[undefined, null, '', ' ', 3].map((value) => ({
    field: 'contents',
    value,
    missing: { contents: null },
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
  'COMMON-18-5 $field 값이 $value인 책은 빠지지 않고 없는 값($missing)으로 내려주며, 아무것도 남기지 않는다',
  async ({ field, value, missing }) => {
    mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), [field]: value }] }))
    const { status, body } = await requestBookList()
    expect(status).toBe(200)
    expect(body.books).toEqual([{ ...BOOK_1, ...missing }])
    expect(warn).not.toHaveBeenCalled()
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
  expect(warn).not.toHaveBeenCalled()
})

test('빈 이름이 섞인 저자는 빈 이름만 빼고 내려준다', async () => {
  const authors = ['저자', ' ', '', '옮긴이']
  mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), authors }] }))
  const { body } = await requestBookList()
  expect(body.books).toMatchObject([{ authors: ['저자', '옮긴이'] }])
})

test('받은 책의 정보가 모두 잘못됐으면 빈 목록이 아니라 502를 준다', async () => {
  mockKakao(createKakaoBody({ documents: [{ title: 3 }, null] }))
  expect(await requestBookList()).toMatchObject({
    status: 502,
    body: { code: 'UPSTREAM_FAILED' },
  })
})

describe('뺀 책의 로그', () => {
  /** 한 줄에 적힌 기록을 읽는다. */
  const readDropped = () => {
    expect(warn).toHaveBeenCalledOnce()
    const line = String(warn.mock.calls[0]?.[0])
    expect(line).not.toContain('\n')
    expect(line).not.toContain('test-key')
    const [, summary, json = ''] = /^(.*?) (\{.*)$/.exec(line) ?? []
    return { summary, ...JSON.parse(json) }
  }

  test('COMMON-18-3 책이 빠지면 검색어, isbn, 항목 이름, 원본 값, 사유를 한 줄로 남기고 API 키는 남기지 않는다', async () => {
    mockKakao(
      createKakaoBody({
        documents: [
          createDocument(1),
          // 없어도 책을 빼지 않는 정가와 책 소개는 적지 않는다.
          {
            ...createDocument(2),
            title: '\n',
            url: 'example.com/2',
            price: 0,
            contents: '',
          },
          { ...createDocument(3), isbn: ' ', url: 3 },
          { ...createDocument(4), publisher: ' ' },
          '책이 아닌 값',
        ],
      }),
    )

    const { body } = await requestBookList('query=하루키&page=1')
    expect(body.books).toHaveLength(1)
    const reason = expect.stringMatching(/./)
    expect(readDropped()).toEqual({
      summary: 'kakao upstream=200 dropped=4',
      query: '하루키',
      dropped: [
        {
          title: '\n',
          isbn: '8972751002 9788972751002',
          issues: [
            { field: 'title', value: '\n', reason },
            { field: 'url', value: 'example.com/2', reason },
          ],
        },
        {
          title: '책 3',
          isbn: ' ',
          issues: [{ field: 'url', value: 3, reason }],
        },
        {
          title: '책 4',
          isbn: '8972751004 9788972751004',
          issues: [{ field: 'publisher', value: ' ', reason }],
        },
        { issues: [{ field: '', value: '책이 아닌 값', reason }] },
      ],
    })
    expect(log).not.toHaveBeenCalled()
  })

  test('COMMON-18-4 책이 빠지면 그 책의 제목을 남기고, 제목이 없거나 잘못된 책도 isbn을 남긴다', async () => {
    mockKakao(
      createKakaoBody({
        documents: [
          createDocument(1),
          { ...createDocument(2), publisher: '' },
          { ...createDocument(3), title: undefined },
          { ...createDocument(4), title: 3 },
        ],
      }),
    )

    await requestBookList()
    const { dropped } = readDropped()
    expect(dropped).toMatchObject([
      { title: '책 2', isbn: '8972751002 9788972751002' },
      { isbn: '8972751003 9788972751003' },
      { title: 3, isbn: '8972751004 9788972751004' },
    ])
    expect(dropped[1]).not.toHaveProperty('title')
  })

  test('모두 빠지면 뺀 기록과 실패 로그를 함께 남기고, 실패 로그에는 검색어와 받은 값을 적지 않는다', async () => {
    mockKakao(createKakaoBody({ documents: [{ title: '비밀제목' }] }))

    expect(await requestBookList('query=비밀검색어&page=1')).toMatchObject({
      status: 502,
      body: { code: 'UPSTREAM_FAILED' },
    })
    expect(readDropped()).toMatchObject({ query: '비밀검색어' })
    expect(log).toHaveBeenCalledOnce()
    expect(String(log.mock.calls[0]?.[0])).not.toMatch(/비밀|test-key/)
  })
})
