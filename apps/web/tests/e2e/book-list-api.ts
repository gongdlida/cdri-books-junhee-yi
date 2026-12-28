import type { Page, Route } from '@playwright/test'

import type {
  BookListRequest,
  BookListResponse,
} from '@/server/book/search/book-list/contract'
import type { ErrorCode, ErrorResponse } from '@/server/common/contract'

const SEARCH_TARGETS = ['title', 'person', 'publisher'] as const

class FailureReply {
  readonly options: Parameters<Route['fulfill']>[0]

  constructor(options: FailureReply['options']) {
    this.options = options
  }
}

export const createErrorReply = (status: number, code: ErrorCode) =>
  new FailureReply({ status, json: { code, message: '' } satisfies ErrorResponse })

/** 와이파이 로그인 페이지처럼 다른 곳이 대신 보낸 응답이다. */
export const createHtmlReply = () =>
  new FailureReply({ contentType: 'text/html', body: '<html>와이파이 로그인</html>' })

/** 약속한 모양이 아닌 응답이다. 화면을 그리다 예상하지 못한 오류가 난다. */
export const createBrokenReply = () =>
  new FailureReply({ json: { totalCount: 1, lastPage: 1 } })

type Reply = BookListResponse | FailureReply

/** BFF의 응답을 정해 둔 값으로 바꾸고, 받은 요청을 순서대로 기록한다. */
export const mockBookList = async (
  page: Page,
  /** attempt는 같은 검색어와 검색 조건, 페이지로 몇 번째 요청인지다. 1부터 센다 */
  createReply: (request: BookListRequest, attempt: number) => Reply | Promise<Reply>,
) => {
  const requests: BookListRequest[] = []

  await page.route('**/api/book/search/book-list?*', async (route) => {
    const params = new URL(route.request().url()).searchParams
    const request = {
      query: params.get('query') ?? '',
      target: SEARCH_TARGETS.find((target) => target === params.get('target')),
      page: Number(params.get('page')),
    }
    requests.push(request)
    const attempt = requests.filter(
      (past) =>
        past.query === request.query &&
        past.target === request.target &&
        past.page === request.page,
    ).length

    const reply = await createReply(request, attempt)
    return route.fulfill(reply instanceof FailureReply ? reply.options : { json: reply })
  })

  return requests
}

type BooksOptions = BookListRequest & {
  totalCount: number
}

/** 제목이 `{검색어} 1권`부터 이어지는 한 페이지를 만든다. */
export const createBooks = ({ query, page, totalCount }: BooksOptions) => {
  const start = (page - 1) * 10
  const count = Math.min(Math.max(totalCount - start, 0), 10)

  return {
    totalCount,
    lastPage: Math.min(Math.max(Math.ceil(totalCount / 10), 1), 50),
    books: Array.from({ length: count }, (_, index) => ({
      id: `${query}-${start + index + 1}`,
      title: `${query} ${start + index + 1}권`,
      thumbnail: '/empty-book.png',
      originalCover: null,
      authors: ['무라카미 하루키', '양억관'],
      publisher: '민음사',
      contents: `${query} ${start + index + 1}권의 책 소개`,
      price: 16000,
      salePrice: 13300,
      url: `https://book.example/${start + index + 1}`,
    })),
  } satisfies BookListResponse
}

/** 끝나지 않는 응답이다. */
export const createPendingReply = () => new Promise<never>(() => {})

/** 밖에서 원할 때 끝낼 수 있는 응답을 만든다. */
export const createGate = () => {
  let open = () => {}
  const opened = new Promise<void>((resolve) => {
    open = resolve
  })
  return { opened, open: () => open() }
}
