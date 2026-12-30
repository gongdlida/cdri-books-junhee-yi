import { expect } from '@playwright/test'
import type { Locator, Page, Route } from '@playwright/test'

import type {
  Book,
  BookListRequest,
  BookListResponse,
} from '@/server/book/search/book-list/contract'
import type { ErrorCode, ErrorResponse } from '@/server/common/contract'
import { LIGHT_GREY, readBox, SUBTITLE_GREY } from '@/tests/e2e/helper'
import type { Box } from '@/tests/e2e/helper'

export const getFavoritesTitle = (page: Page) =>
  page.getByRole('heading', { name: '내가 찜한 책' })

export const openFavorites = async (page: Page) => {
  await page.getByRole('link', { name: '내가 찜한 책' }).click()
  await expect(getFavoritesTitle(page)).toBeVisible()
}

export const getFavoriteList = (page: Page) => page.getByRole('list', { name: '찜한 책' })

export const getFavorites = (page: Page) => getFavoriteList(page).getByRole('listitem')

/** 내가 찜한 책의 총 건수를 확인한다. */
export const expectFavoriteCount = (page: Page, count: number) =>
  expect(page.getByRole('main').getByRole('status')).toHaveText(`총 ${count}건`)

export const getSearchInput = (page: Page) =>
  page.getByRole('textbox', { name: '검색어', exact: true })

export const search = async (page: Page, query: string) => {
  await getSearchInput(page).fill(query)
  await getSearchInput(page).press('Enter')
}

export const getBookList = (page: Page) =>
  page.getByRole('list', { name: '도서 검색 결과' })

export const getBooks = (page: Page) => getBookList(page).getByRole('listitem')

export const getBook = (page: Page, title: string) =>
  page.getByRole('heading', { name: title, exact: true })

export const openSearch = async (page: Page) => {
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
}

/** 검색창 안의 X다. 로고를 누르면 뜨는 다이얼로그의 `초기화`와 다르다. */
export const getResetButton = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: '초기화' })

/** 스켈레톤은 화면 낭독기가 읽지 않는, 글자 없는 줄이다. */
export const getSkeletonRows = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('listitem', { includeHidden: true })
    .filter({ hasNotText: /\S/ })

/** 스켈레톤만 보이고 책은 한 권도 보이지 않는지 확인한다. */
export const expectSkeleton = async (page: Page) => {
  await expect(getSkeletonRows(page)).toHaveCount(10)
  await expect(getSkeletonRows(page).first()).toBeVisible()
  // 화면 낭독기가 읽는 줄이 없어야 한다.
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(0)
}

/** 책이 흐려지지 않고 보이고, 스켈레톤은 없는지 확인한다. */
export const expectClearBooks = async (page: Page) => {
  await expect(getBookList(page)).toBeVisible()
  await expect(getBookList(page)).toHaveCSS('opacity', '1')
  await expect(getSkeletonRows(page)).toHaveCount(0)
}

export const getEmptyText = (page: Page) => page.getByText('검색된 결과가 없습니다.')

export const expectInitialScreen = async (page: Page) => {
  await expect(page).toHaveURL('/')
  await expect(getSearchInput(page)).toHaveValue('')
  await expect(page.getByText('총 0건')).toBeVisible()
  await expect(getEmptyText(page)).toBeVisible()
}

export const getSearchingText = (page: Page) => page.getByText('검색 중…')

/** 책 그림은 꾸미는 그림이라 이름이 없고 역할이 presentation이다. */
export const getEmptyPicture = (page: Page) => page.getByRole('presentation')

export const getPagination = (page: Page) =>
  page.getByRole('navigation', { name: '페이지' })

export const getPageButton = (page: Page, name: string) =>
  getPagination(page).getByRole('button', { name, exact: true })

export const expectCurrentPage = (page: Page, number: number) =>
  expect(getPageButton(page, `${number}페이지`)).toHaveAttribute('aria-current', 'page')

export const getFailedText = (page: Page) =>
  page.getByText('검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요')

/** 화면 낭독기에만 알리는 글자는 폭이 1px이라 toBeVisible로 구분되지 않는다. */
export const expectSearchingOnScreen = (page: Page, expected: boolean) =>
  expect
    .poll(async () => ((await getSearchingText(page).boundingBox())?.width ?? 0) > 1)
    .toBe(expected)

export const getDetailButton = (page: Page) =>
  page.getByRole('button', { name: '상세검색' })

export const getDetailInput = (page: Page) =>
  page.getByRole('textbox', { name: '상세 검색어' })

export const getTargetSelect = (page: Page) =>
  page.getByRole('combobox', { name: '검색 조건' })

export const getDetailSubmit = (page: Page) =>
  page.getByRole('button', { name: '검색하기' })

/** 팝업을 열어 처음 값인 제목으로 검색한다. */
export const searchDetail = async (page: Page, query: string) => {
  await getDetailButton(page).click()
  await getDetailInput(page).fill(query)
  await getDetailSubmit(page).click()
}

/** 팝업을 열어 들어 있는 조건과 검색어를 확인한다. */
export const expectDetail = async (page: Page, target: string, query: string) => {
  await getDetailButton(page).click()
  await expect(getTargetSelect(page)).toHaveText(target)
  await expect(getDetailInput(page)).toHaveValue(query)
}

export const getHistory = (page: Page) => page.getByRole('list', { name: '검색 기록' })

/** 검색창을 눌러 연 기록이 위에서부터 이 순서인지 확인한다. */
export const expectHistory = async (page: Page, keywords: string[]) => {
  await getSearchInput(page).click()
  await expect(getHistory(page).getByRole('listitem')).toHaveText(keywords)
}

export const getHeart = (page: Page, order: number) =>
  getBooks(page)
    .nth(order - 1)
    .getByRole('button', { name: '찜하기' })

/** 하트가 찜한 상태인지 확인한다. */
export const expectFavorite = (heart: Locator, expected: boolean) =>
  expect(heart).toHaveAttribute('aria-pressed', String(expected))

/** 펼치거나 접는 움직임이 끝날 때까지 기다린다. */
export const waitForMotion = (book: Locator) =>
  book.evaluate((item) =>
    Promise.all(item.getAnimations().map(({ finished }) => finished)),
  )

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
      saleStatus: '정상판매',
    })),
  } satisfies BookListResponse
}

/** 밖에서 원할 때 끝낼 수 있는 응답을 만든다. */
export const createGate = () => {
  let open = () => {}
  const opened = new Promise<void>((resolve) => {
    open = resolve
  })
  return { opened, open: () => open() }
}

type Failure = { method: 'put' | 'delete'; bookKey: string }

/** 찜의 저장이 wait(기본 0.3초) 뒤에 끝나게 한다. failures에 적은 저장은 한 번씩 실패한다. */
export const slowDownSaving = (page: Page, failures: Failure[] = [], wait = 300) =>
  page.addInitScript(
    ({ remaining, wait }) => {
      const delay = (target: EventTarget, types: string[]) => {
        for (const type of types) {
          target.addEventListener(type, (event) => {
            if (!event.isTrusted) return
            event.stopImmediatePropagation()
            setTimeout(() => target.dispatchEvent(new Event(type)), wait)
          })
        }
      }

      const open = IDBDatabase.prototype.transaction
      IDBDatabase.prototype.transaction = function (...args) {
        const transaction = open.apply(this, args)
        const isSaving = transaction.objectStoreNames.contains('favorites')
        if (isSaving && transaction.mode === 'readwrite') {
          delay(transaction, ['complete', 'abort'])
        }
        return transaction
      }

      const failOnce = (
        request: IDBRequest,
        transaction: IDBTransaction,
        { method, bookKey }: Failure,
      ) => {
        const index = remaining.findIndex(
          (failure) => failure.method === method && failure.bookKey === bookKey,
        )
        if (index === -1) return
        remaining.splice(index, 1)
        delay(request, ['success', 'error'])
        transaction.abort()
      }

      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        const request = put.apply(this, args)
        failOnce(request, this.transaction, { method: 'put', bookKey: args[0].bookKey })
        return request
      }
      const remove = IDBObjectStore.prototype.delete
      IDBObjectStore.prototype.delete = function (...args) {
        const request = remove.apply(this, args)
        const bookKey = Array.isArray(args[0]) ? String(args[0][1]) : ''
        failOnce(request, this.transaction, { method: 'delete', bookKey })
        return request
      }
    },
    { remaining: failures, wait },
  )

/** 찜을 읽는 것만 앞에서부터 count번 실패하게 한다. 저장은 된다. */
export const breakReading = (page: Page, count: number) =>
  page.addInitScript((max) => {
    const getAll = IDBIndex.prototype.getAll
    let failed = 0
    IDBIndex.prototype.getAll = function (...args) {
      if (this.objectStore.name === 'favorites' && failed < max) {
        failed += 1
        throw new Error('찜을 읽을 수 없습니다.')
      }
      return getAll.apply(this, args)
    }
  }, count)

/** 저장소가 1.5초 뒤에 열리게 한다. */
export const slowDownOpening = (page: Page) =>
  page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args)
      request.addEventListener('success', (event) => {
        if (!event.isTrusted) return
        event.stopImmediatePropagation()
        setTimeout(() => request.dispatchEvent(new Event('success')), 1500)
      })
      return request
    }
  })

/** 표지는 옆의 제목이 뜻을 전하는 그림이라 이름이 없다. */
export const getCover = (book: Locator) => book.getByRole('presentation')

/** 표지의 자리를 읽는다. 펼친 표지의 높이는 279.85px이고 화면에는 280줄로 칠해진다. */
export const readCoverBox = async (cover: Locator) => {
  const box = await readBox(cover)
  return { ...box, height: Math.round(box.height) }
}

/** 책을 그림으로 찍어, 표지 자리의 색을 왼쪽 위를 기준으로 읽는 함수를 준다. */
export const readCoverPixels = async (book: Locator, coverBox: Box) => {
  const { x, y } = await readBox(book)
  const { width, height } = coverBox
  const area = { left: coverBox.x - x, top: coverBox.y - y, width, height }
  const png = (await book.screenshot()).toString('base64')
  const pixels = await book.evaluate(
    async (_, { png, area }) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const context = Object.assign(document.createElement('canvas'), {
        width: image.width,
        height: image.height,
      }).getContext('2d')
      if (!context) throw new Error('그림을 읽을 수 없습니다.')
      context.drawImage(image, 0, 0)
      return [...context.getImageData(area.left, area.top, area.width, area.height).data]
    },
    { png, area },
  )
  return (left: number, top: number) => {
    const start = (Math.floor(top) * width + Math.floor(left)) * 4
    return `rgb(${pixels.slice(start, start + 3).join(', ')})`
  }
}

/**
 * 기본 표지는 이름도 글자도 없어, 표지가 보이는 다른 책(loaded)과 같은 자리의 색으로 찾는다.
 * 네 모서리는 배경의 회색이고, 가운데 줄에는 책을 그린 선의 회색이 있다. 찾은 자리를 돌려준다.
 */
export const expectDefaultCover = async (book: Locator, loaded: Locator) => {
  // 깨진 그림이 남아 있지 않다.
  await expect(getCover(book)).toHaveCount(0)
  const cover = await readCoverBox(getCover(loaded).first())
  const top = cover.y - (await readBox(loaded)).y + (await readBox(book)).y
  const read = await readCoverPixels(book, { ...cover, y: top })

  const { width, height } = cover
  const corners = [1, width - 2].flatMap((x) => [1, height - 2].map((y) => read(x, y)))
  expect(corners).toEqual(corners.map(() => LIGHT_GREY))
  const middle = Array.from({ length: width }, (_, x) => read(x, height / 2))
  expect(middle).toContain(SUBTITLE_GREY)
  return cover
}

/** 첫 책의 값만 바꾼 검색 결과를 연다. */
export const openTenBooks = async (page: Page, changed: Partial<Book> = {}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 10 })
    return {
      ...rest,
      books: books.map((book, index) => (index === 0 ? { ...book, ...changed } : book)),
    }
  })
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
}

export const getBuyLink = (book: Locator) => book.getByRole('link', { name: '구매하기' })

/** 가격이 없거나 품절, 절판된 책은 `구매하기` 대신 이 이름이다. */
export const getSellerLink = (book: Locator) =>
  book.getByRole('link', { name: '판매처 확인' })

export const getExpandButton = (book: Locator) =>
  book.getByRole('button', { name: '상세보기' })

/** 첫 책의 책 소개다. */
export const getIntroduction = (page: Page) => page.getByText('하루키 1권의 책 소개')
