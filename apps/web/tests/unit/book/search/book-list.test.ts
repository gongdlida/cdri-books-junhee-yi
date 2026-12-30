import { expect, test } from 'vitest'

import {
  BOOK_1,
  createDocument,
  createKakaoBody,
  kakao,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

test('화면에 필요한 값만 내려주고, Kakao에 10개씩 요청한다', async () => {
  mockKakao(createKakaoBody())

  expect(await requestBookList('query= 하루키 &page=2')).toEqual({
    status: 200,
    body: { totalCount: 25, lastPage: 3, books: [BOOK_1] },
  })
  const [url, init] = kakao.mock.calls[0] ?? []
  expect(Object.fromEntries(new URL(String(url)).searchParams)).toEqual({
    query: '하루키',
    page: '2',
    size: '10',
  })
  expect(new Headers(init?.headers).get('Authorization')).toBe('KakaoAK test-key')
})

test.each(['title', 'person', 'publisher'])(
  '검색 조건 %s를 Kakao에 그대로 보낸다',
  async (target) => {
    mockKakao(createKakaoBody())
    const { status } = await requestBookList(`query=하루키&target=${target}&page=1`)
    expect(status).toBe(200)
    const url = new URL(String(kakao.mock.calls[0]?.[0]))
    expect(url.searchParams.get('target')).toBe(target)
  },
)

test.each([
  { name: 'ISBN이 둘 다 있으면 ISBN13', isbn: '8972751001 9788972751001' },
  { name: 'ISBN13이 먼저 와도 ISBN13', isbn: '9788972751001 8972751001' },
  { name: 'ISBN10만 있으면 ISBN10', isbn: '897275100X', id: '897275100X' },
  { name: 'ISBN이 비어 있으면 도서 링크', isbn: '', id: 'https://example.com/1' },
  { name: 'ISBN이 없으면 도서 링크', isbn: undefined, id: 'https://example.com/1' },
])('같은 책의 기준은 $name이다', async ({ isbn, id = '9788972751001' }) => {
  mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), isbn }] }))
  const { body } = await requestBookList()
  expect(body.books).toMatchObject([{ id }])
})

test('ISBN과 도서 링크가 모두 없고 제목, 저자, 출판사가 같은 책은 두 번째부터 구분할 수 없는 책으로 알린다', async () => {
  const book = { ...createDocument(1), isbn: '', url: '' }
  const others = [
    { ...book, title: '다른 제목' },
    { ...book, authors: ['다른 저자'] },
    { ...book, publisher: '다른 출판사' },
  ]
  mockKakao(
    createKakaoBody({
      documents: [
        book,
        ...others,
        { ...book, contents: '다른 책 소개' },
        // 빈 이름은 화면에 보이지 않아 저자가 같은 책이다.
        { ...book, authors: ['저자', ' '] },
        book,
      ],
    }),
  )
  const { body } = await requestBookList()
  expect(
    body.books.map(({ isDuplicate = false }: { isDuplicate?: boolean }) => isDuplicate),
  ).toEqual([false, false, false, false, true, true, true])
  const ids = body.books.map(({ id }: { id: string }) => id)
  expect(new Set(ids).size).toBe(7)

  // 다시 받아도 첫 번째 책의 id는 같다.
  mockKakao(createKakaoBody({ documents: [book] }))
  expect((await requestBookList()).body.books[0].id).toBe(ids[0])
})

test('결과가 없으면 빈 목록을 준다', async () => {
  mockKakao(createKakaoBody({ total: 0, isEnd: true, documents: [] }))
  expect(await requestBookList()).toEqual({
    status: 200,
    body: { totalCount: 0, lastPage: 1, books: [] },
  })
})
