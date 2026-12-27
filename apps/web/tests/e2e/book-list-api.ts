import type { Page } from '@playwright/test'

type BookListRequest = {
  query: string
  page: number
  /** 같은 검색어와 페이지로 몇 번째 요청인지. 1부터 센다 */
  attempt: number
}

type BookListReply =
  | { status?: number; body: unknown }
  /** 인터넷이 끊긴 것처럼 요청이 닿지 않는다 */
  | 'offline'

/** BFF의 응답을 정해 둔 값으로 바꾸고, 받은 요청을 순서대로 기록한다. */
export const mockBookList = async (
  page: Page,
  reply: (request: BookListRequest) => BookListReply | Promise<BookListReply>,
) => {
  const requests: BookListRequest[] = []

  await page.route('**/api/book/search/book-list?*', async (route) => {
    const params = new URL(route.request().url()).searchParams
    const query = params.get('query') ?? ''
    const pageNumber = Number(params.get('page'))
    const attempt =
      requests.filter((past) => past.query === query && past.page === pageNumber).length +
      1
    const request = { query, page: pageNumber, attempt }
    requests.push(request)

    const result = await reply(request)
    if (result === 'offline') return route.abort('internetdisconnected')

    const { status = 200, body } = result
    return route.fulfill({
      status,
      contentType: typeof body === 'string' ? 'text/html' : 'application/json',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  })

  return requests
}

type BooksOptions = {
  query: string
  page: number
  totalCount: number
  lastPage?: number
}

/** 제목이 `{검색어} 1권`부터 이어지는 한 페이지를 만든다. */
export const createBooks = ({
  query,
  page,
  totalCount,
  lastPage = Math.min(Math.max(Math.ceil(totalCount / 10), 1), 50),
}: BooksOptions) => {
  const start = (page - 1) * 10
  const count = Math.min(Math.max(totalCount - start, 0), 10)

  return {
    body: {
      totalCount,
      lastPage,
      books: Array.from({ length: count }, (_, index) => ({
        id: `${query}-${start + index + 1}`,
        title: `${query} ${start + index + 1}권`,
        authors: ['무라카미 하루키', '양억관'],
      })),
    },
  }
}

export const serverError = { status: 502, body: { code: 'UPSTREAM_FAILED', message: '' } }

/** 밖에서 원할 때 끝낼 수 있는 응답을 만든다. */
export const createGate = () => {
  let open = () => {}
  const opened = new Promise<void>((resolve) => {
    open = resolve
  })
  return { opened, open: () => open() }
}
