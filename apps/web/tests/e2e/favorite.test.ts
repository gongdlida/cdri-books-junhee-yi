import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'

import { createBooks, createBrokenReply, mockBookList } from './book-list-api'
import { FAVORITE_EMPTY, FAVORITE_RED, WHITE } from './color'
import {
  expectHistory,
  getBook,
  getBooks,
  getPageButton,
  getRetryButton,
  search,
} from './screen'

/** 앞에서부터 책의 값을 바꾼 검색 결과를 준비한다. 책의 id는 `하루키-1`부터다. */
const mockBooks = (page: Page, changed: Partial<Book>[] = []) =>
  mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return {
      ...rest,
      books: books.map((book, index) => ({ ...book, ...changed[index] })),
    }
  })

const openBooks = async (page: Page) => {
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
}

const getHeart = (page: Page, order: number) =>
  getBooks(page)
    .nth(order - 1)
    .getByRole('button', { name: '찜하기' })

const getHearts = (page: Page) => getBooks(page).getByRole('button', { name: '찜하기' })

const expectFavorite = (heart: Locator, expected: boolean) =>
  expect(heart).toHaveAttribute('aria-pressed', String(expected))

/** 적은 순번의 책만 찜했는지 확인한다. */
const expectFavorites = async (page: Page, orders: number[]) => {
  for (const order of Array.from({ length: 10 }, (_, index) => index + 1)) {
    await expectFavorite(getHeart(page, order), orders.includes(order))
  }
}

/** 지금부터 하트가 바뀐 상태를 순서대로 모은다. 잠깐 바뀌었다 돌아온 것도 남는다. */
const watchHeart = async (heart: Locator) => {
  const seen = await heart.evaluateHandle((button) => {
    const states: (string | null)[] = []
    new MutationObserver(() => states.push(button.ariaPressed)).observe(button, {
      attributeFilter: ['aria-pressed'],
    })
    return states
  })
  return () => seen.jsonValue()
}

type Failure = { method: 'put' | 'delete'; bookKey: string }

/** 찜의 저장이 0.3초 뒤에 끝나게 한다. failures에 적은 저장은 한 번씩 실패한다. */
const slowDownSaving = (page: Page, failures: Failure[] = []) =>
  page.addInitScript((remaining) => {
    const delay = (target: EventTarget, types: string[]) => {
      for (const type of types) {
        target.addEventListener(type, (event) => {
          if (!event.isTrusted) return
          event.stopImmediatePropagation()
          setTimeout(() => target.dispatchEvent(new Event(type)), 300)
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
  }, failures)

/** 저장이 모두 끝나고 저장된 값을 다시 읽을 만큼 기다린다. 저장 한 번은 0.3초가 걸린다. */
const waitForSaves = (page: Page, count: number) => page.waitForTimeout(300 * count + 300)

test('하트를 누르면 찜하고 다시 누르면 해제한다. 새로고침해도 같다', async ({ page }) => {
  await mockBooks(page)
  await openBooks(page)
  await expectFavorites(page, [])

  await getHeart(page, 1).click()
  await getHeart(page, 3).click()
  await expectFavorites(page, [1, 3])
  await page.reload()
  await expectFavorites(page, [1, 3])

  await getHeart(page, 1).click()
  await expectFavorites(page, [3])
  await page.reload()
  await expectFavorites(page, [3])

  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await expectFavorites(page, [])
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectFavorites(page, [3])
})

for (const { count, expected } of [
  { count: 3, expected: true },
  { count: 4, expected: false },
]) {
  test(`COMMON-10-7 같은 하트를 빠르게 ${count}번 누르면 마지막에 누른 상태가 보이고, 새로고침해도 같다`, async ({
    page,
  }) => {
    await slowDownSaving(page)
    await mockBooks(page)
    await openBooks(page)
    const heart = getHeart(page, 1)
    const readStates = await watchHeart(heart)

    const states = Array.from({ length: count }, (_, index) => index % 2 === 0)
    for (const state of states) {
      await heart.click()
      await expectFavorite(heart, state)
    }
    await waitForSaves(page, count)
    // 앞의 저장이 끝날 때 하트가 되돌아가지 않아야 한다.
    expect(await readStates()).toEqual(states.map(String))

    await page.reload()
    await expectFavorite(heart, expected)
  })
}

test('먼저 누른 것만 저장하지 못하면 뒤에 누른 상태가 그대로 보이고, 새로고침해도 같다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await mockBooks(page)
  await openBooks(page)
  const heart = getHeart(page, 1)
  const readStates = await watchHeart(heart)

  for (const state of [true, false, true]) {
    await heart.click()
    await expectFavorite(heart, state)
  }
  await waitForSaves(page, 3)
  expect(await readStates()).toEqual(['true', 'false', 'true'])

  await page.reload()
  await expectFavorite(heart, true)
})

test('찜하지 못하면 그 책만 빈 하트로 돌아가고, 그 사이에 찜한 책은 그대로다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await mockBooks(page)
  await openBooks(page)
  const readFailed = await watchHeart(getHeart(page, 1))
  const readSaved = await watchHeart(getHeart(page, 2))

  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)
  await getHeart(page, 2).click()
  await waitForSaves(page, 2)
  expect(await readFailed()).toEqual(['true', 'false'])
  expect(await readSaved()).toEqual(['true'])

  await page.reload()
  await expectFavorites(page, [2])
})

test('찜을 해제하지 못하면 채워진 하트로 돌아간다', async ({ page }) => {
  await slowDownSaving(page, [{ method: 'delete', bookKey: '하루키-1' }])
  await mockBooks(page)
  await openBooks(page)
  await getHeart(page, 1).click()
  await waitForSaves(page, 1)

  const readStates = await watchHeart(getHeart(page, 1))
  await getHeart(page, 1).click()
  await waitForSaves(page, 1)
  expect(await readStates()).toEqual(['false', 'true'])

  await page.reload()
  await expectFavorites(page, [1])
})

test('COMMON-10-9 ISBN이 없는 책도 찜할 수 있고, 다른 책의 하트는 바뀌지 않는다', async ({
  page,
}) => {
  // ISBN이 없으면 도서 링크로 구분한다. (D-17)
  const urls = ['https://book.example/a', 'https://book.example/b']
  await mockBooks(
    page,
    urls.map((url) => ({ id: url, url })),
  )
  await openBooks(page)

  await getHeart(page, 1).click()
  await expectFavorites(page, [1])
  await page.reload()
  await expectFavorites(page, [1])
})

test('COMMON-10-11 표지를 불러오지 못한 책에도 하트가 보이고, 펼쳐도 보인다', async ({
  page,
}) => {
  await mockBooks(page, [{ thumbnail: '/no-such-cover.png' }])
  await openBooks(page)
  const book = getBooks(page).first()
  await expect(book.getByRole('presentation')).toHaveCount(0)
  await expect(getHeart(page, 1)).toBeVisible()
  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)

  await book.getByRole('button', { name: '상세보기' }).click()
  await expect(getHeart(page, 1)).toBeVisible()
  await expectFavorite(getHeart(page, 1), true)
})

test('펼친 책의 원본 그림 위에도 하트가 있어 누를 수 있다', async ({ page }) => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="696"><rect width="100%" height="100%"/></svg>'
  await mockBooks(page, [
    { originalCover: `data:image/svg+xml,${encodeURIComponent(svg)}` },
  ])
  await openBooks(page)
  const book = getBooks(page).first()
  await book.getByRole('button', { name: '상세보기' }).click()
  // 작은 그림과 그 위에 겹친 원본이다.
  await expect(book.getByRole('presentation')).toHaveCount(2)

  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)
})

test('COMMON-12-1 두 탭에서 서로 다른 책을 찜하면 새로고침한 뒤 두 권 모두 남아 있다', async ({
  page,
}) => {
  const other = await page.context().newPage()
  const tabs = [page, other]
  for (const tab of tabs) {
    await mockBooks(tab)
    await openBooks(tab)
    await expectFavorites(tab, [])
  }

  await getHeart(page, 1).click()
  await expectFavorites(page, [1])
  await getHeart(other, 2).click()
  await expectFavorite(getHeart(other, 2), true)

  for (const tab of tabs) {
    await tab.reload()
    await expectFavorites(tab, [1, 2])
  }
})

test('COMMON-12-2 찜한 책인지 읽기 전에는 하트가 없고, 찜한 책의 빈 하트가 잠깐이라도 보이지 않는다', async ({
  page,
}) => {
  await mockBooks(page)
  await openBooks(page)
  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)

  await page.addInitScript(() => {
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
    // 첫 책의 하트가 화면에 보인 상태를 모두 모은다.
    const seen = new Set<string | null>()
    new MutationObserver(() => {
      const heart = document.querySelector('main li [aria-pressed]')
      if (heart) seen.add(heart.ariaPressed)
    }).observe(document, { subtree: true, childList: true, attributes: true })
    Object.assign(window, { readSeenHearts: () => [...seen] })
  })
  await page.reload()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getHearts(page)).toHaveCount(0)

  await expectFavorites(page, [1])
  expect(await page.evaluate('window.readSeenHearts()')).toEqual(['true'])
})

/** 찜을 읽는 것만 앞에서부터 count번 실패하게 한다. 저장은 된다. */
const breakReading = (page: Page, count: number) =>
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

test('COMMON-12-3 저장소를 열지 못해 찜한 책인지 읽지 못해도 검색 결과와 빈 하트가 보이고, 눌러도 오류가 나지 않는다', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new Error('저장소를 열 수 없습니다.')
    }
  })
  await mockBooks(page)
  await openBooks(page)
  await expectFavorites(page, [])

  await getHeart(page, 1).click()
  await expectFavorites(page, [])
  expect(errors).toEqual([])
})

test('찜을 읽지 못한 채 하트를 눌러 저장하지 못하면 빈 하트로 돌아간다', async ({
  page,
}) => {
  await breakReading(page, Number.MAX_SAFE_INTEGER)
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await mockBooks(page)
  await openBooks(page)
  await expectFavorites(page, [])

  const readStates = await watchHeart(getHeart(page, 1))
  await getHeart(page, 1).click()
  await waitForSaves(page, 1)
  expect(await readStates()).toEqual(['true', 'false'])
  await expectFavorites(page, [])
})

test('찜을 읽지 못했어도 하트를 눌러 저장되면 전에 찜한 책까지 보인다', async ({
  page,
}) => {
  await mockBooks(page)
  await openBooks(page)
  await getHeart(page, 2).click()
  await expectFavorites(page, [2])

  // 처음 읽을 때와 한 번 더 읽을 때만 실패한다.
  await breakReading(page, 2)
  await page.reload()
  await expectFavorites(page, [])
  await getHeart(page, 1).click()
  await expectFavorites(page, [1, 2])
})

test('버전 1의 저장소를 쓰던 브라우저에서도 검색 기록이 남아 있고 찜할 수 있다', async ({
  page,
}) => {
  await mockBooks(page)
  // 앱을 열기 전에 같은 주소의 그림을 열어, 찜하기가 없던 때의 저장소를 만든다.
  await page.goto('/empty-book.png')
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('certicos-books', 1)
        request.onerror = () => reject(request.error)
        request.onupgradeneeded = () => {
          const store = request.result.createObjectStore('searchHistory', {
            keyPath: ['userId', 'keyword'],
          })
          store.createIndex('searchedAt', ['userId', 'searchedAt'])
          store.put({ userId: 'guest', keyword: '하루키', searchedAt: 1 })
          store.put({ userId: 'guest', keyword: '김영하', searchedAt: 2 })
        }
        request.onsuccess = () => {
          request.result.close()
          resolve()
        }
      }),
  )

  await page.goto('/')
  await expectHistory(page, ['김영하', '하루키'])
  await search(page, '하루키')
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await getHeart(page, 1).click()
  await expectFavorites(page, [1])

  await page.reload()
  await expectFavorites(page, [1])
  await expectHistory(page, ['하루키', '김영하'])
})

test('예상하지 못한 오류 화면에서 다시 시도해도 찜한 책은 채워진 하트로 보인다', async ({
  page,
}) => {
  await mockBookList(page, (request, attempt) =>
    request.query === '오류' && attempt === 1
      ? createBrokenReply()
      : createBooks({ query: '하루키', page: request.page, totalCount: 10 }),
  )
  await openBooks(page)
  await getHeart(page, 1).click()
  await expectFavorites(page, [1])

  await search(page, '오류')
  await expect(page.getByText('화면을 불러오지 못했어요')).toBeVisible()
  await getRetryButton(page).click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expectFavorites(page, [1])
})

test('키보드로 찜하고 해제할 수 있고, 하트를 선택한 자리가 그대로다', async ({
  page,
}) => {
  await mockBooks(page)
  await openBooks(page)
  const heart = getHeart(page, 1)
  await heart.focus()

  await page.keyboard.press('Enter')
  await expectFavorite(heart, true)
  await expect(heart).toBeFocused()
  await page.keyboard.press('Space')
  await expectFavorite(heart, false)
  await expect(heart).toBeFocused()
})

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

/** 흰 바탕에 칠했을 때 보이는 색을 읽는다. 투명도가 있으면 브라우저가 다른 모양으로 적어 글자로는 비교할 수 없다. */
const paintOnWhite = (page: Page, color: string) =>
  page.evaluate((painted) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('색을 읽을 수 없습니다.')
    for (const layer of ['white', painted]) {
      context.fillStyle = layer
      context.fillRect(0, 0, 1, 1)
    }
    return [...context.getImageData(0, 0, 1, 1).data].join()
  }, color)

/** 하트 그림의 크기, 안쪽과 테두리의 색, 표지의 위와 오른쪽 끝에서 떨어진 거리를 읽는다. */
const readHeart = async (page: Page) => {
  const cover = await readBox(getBooks(page).first().getByRole('presentation'))
  const { fill, stroke, x, y, width, height } = await getHeart(page, 1).evaluate(
    ({ firstElementChild: picture }) => {
      const shape = picture?.firstElementChild
      if (!picture || !shape) throw new Error('하트 그림이 없습니다.')
      const { x, y, width, height } = picture.getBoundingClientRect()
      const { fill, stroke } = getComputedStyle(shape)
      return { fill, stroke, x, y, width, height }
    },
  )
  return {
    fill: await paintOnWhite(page, fill),
    stroke,
    size: [width, height],
    top: y - cover.y,
    right: cover.x + cover.width - (x + width),
  }
}

for (const width of [1440, 390, 320]) {
  test(`화면 폭 ${width}px에서 하트는 표지의 오른쪽 위에 정한 크기와 색으로 보이고, 24px 넓이로 누를 수 있다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await mockBooks(page)
    await openBooks(page)
    const empty = await paintOnWhite(page, FAVORITE_EMPTY)
    const filled = await paintOnWhite(page, FAVORITE_RED)
    const small = { size: [18, 18], top: 2, right: 2, stroke: WHITE }
    const large = { size: [24, 24], top: 8, right: 8, stroke: WHITE }

    expect(await readHeart(page)).toEqual({ ...small, fill: empty })
    expect(await readBox(getHeart(page, 1))).toMatchObject({ width: 24, height: 24 })
    await getHeart(page, 1).click()
    await expectFavorite(getHeart(page, 1), true)
    // 마우스를 올린 동안에는 투명도만 바뀌고 색은 같다.
    expect(await readHeart(page)).toEqual({ ...small, fill: filled })

    await getBooks(page).first().getByRole('button', { name: '상세보기' }).click()
    await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()
    expect(await readHeart(page)).toEqual({ ...large, fill: filled })
    expect(await readBox(getHeart(page, 1))).toMatchObject({ width: 24, height: 24 })
    await getHeart(page, 1).click()
    await expectFavorite(getHeart(page, 1), false)
    expect(await readHeart(page)).toEqual({ ...large, fill: empty })

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}
