import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import {
  createBooks,
  expectFavorite,
  getBooks,
  getHeart,
  mockBookList,
  slowDownSaving,
} from '@/tests/e2e/book/helper'
import { readBox, toRgb, WHITE } from '@/tests/e2e/helper'

const getToast = (page: Page) =>
  page.getByRole('region', { name: '알림' }).getByRole('dialog')

const TOAST_BLACK = toRgb('#222222')

const RETRY_FAILED = '지금은 찜을 저장할 수 없어요'

/** 책의 id는 `하루키-1`부터다. first로 첫 책의 값을 바꾼다. */
const openBooks = async (page: Page, first: Partial<Book> = {}) => {
  await mockBookList(page, (request) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 21 })
    return {
      ...rest,
      books: books.map((book, index) => (index === 0 ? { ...book, ...first } : book)),
    }
  })
  await page.goto('/?query=하루키')
  await expect(getBooks(page)).toHaveCount(10)
}

const openFavorites = async (page: Page) => {
  await page.getByRole('link', { name: '내가 찜한 책' }).click()
  await expect(page.getByRole('heading', { name: '내가 찜한 책' })).toBeVisible()
}

const getFavoriteBooks = (page: Page) =>
  page.getByRole('list', { name: '찜한 책' }).getByRole('listitem')

const getToastRetry = (page: Page) =>
  getToast(page).getByRole('button', { name: '다시 시도' })

test('COMMON-10-2 찜하지 못하면 빈 하트로 돌아가고 책 제목이 있는 토스트가 보인다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)

  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)
  await expect(getToast(page)).toContainText("'하루키 1권' 책을 찜하지 못했어요")
  await expect(getToastRetry(page)).toBeVisible()
  await expectFavorite(getHeart(page, 1), false)
})

test('COMMON-10-14 제목이 없는 책을 찜하거나 해제하지 못하면 토스트에 제목 없이 알린다', async ({
  page,
}) => {
  await slowDownSaving(page, [
    { method: 'put', bookKey: '하루키-1' },
    { method: 'delete', bookKey: '하루키-1' },
  ])
  await openBooks(page, { title: null })

  await getHeart(page, 1).click()
  await expect(
    getToast(page).getByText('책을 찜하지 못했어요', { exact: true }),
  ).toBeVisible()
  await expectFavorite(getHeart(page, 1), false)

  // 다시 시도해 찜한 뒤에 해제한다.
  await getToastRetry(page).click()
  await expectFavorite(getHeart(page, 1), true)
  await page.waitForTimeout(600)
  await getHeart(page, 1).click()
  await expect(
    getToast(page).getByText('찜을 해제하지 못했어요', { exact: true }),
  ).toBeVisible()
  await expectFavorite(getHeart(page, 1), true)
})

test('COMMON-10-3 토스트의 다시 시도를 눌러 저장되면 채워진 하트로 바뀌고 토스트가 사라진다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)

  await getHeart(page, 1).click()
  await getToastRetry(page).click()
  await expectFavorite(getHeart(page, 1), true)
  await page.waitForTimeout(600)
  await expect(getToast(page)).toHaveCount(0)
  await expectFavorite(getHeart(page, 1), true)

  await page.reload()
  await expectFavorite(getHeart(page, 1), true)
})

test('COMMON-10-3 해제하지 못한 뒤 다시 시도를 눌러 저장되면 빈 하트로 바뀐다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'delete', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).click()
  await page.waitForTimeout(600)

  await getHeart(page, 1).click()
  await getToastRetry(page).click()
  await expectFavorite(getHeart(page, 1), false)
  await page.waitForTimeout(600)
  await page.reload()
  await expectFavorite(getHeart(page, 1), false)
})

test('COMMON-10-4 다시 시도해도 저장하지 못하면 되돌린 하트와 안내 문구만 보인다', async ({
  page,
}) => {
  const failure = { method: 'put', bookKey: '하루키-1' } as const
  await slowDownSaving(page, [failure, failure])
  await openBooks(page)

  await getHeart(page, 1).click()
  await getToastRetry(page).click()
  await expect(getToast(page)).toHaveText(RETRY_FAILED)
  await expect(getToast(page).getByRole('button')).toHaveCount(0)
  await expectFavorite(getHeart(page, 1), false)
})

test('COMMON-10-5 하트를 누른 뒤 다른 페이지로 이동해도 토스트가 보이고, 다시 시도하면 저장된다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }], 1500)
  await openBooks(page)

  await getHeart(page, 1).click()
  await openFavorites(page)
  // 옮긴 뒤에 실패해야 이 조건을 확인할 수 있다.
  await expect(getToast(page)).toHaveCount(0)
  await expect(getToast(page)).toContainText("'하루키 1권' 책을 찜하지 못했어요")
  await expect(getFavoriteBooks(page)).toHaveCount(0)

  await getToastRetry(page).click()
  await expect(getFavoriteBooks(page)).toHaveCount(1)
  await page.waitForTimeout(2000)
  await page.reload()
  await expect(getFavoriteBooks(page)).toHaveCount(1)
})

test('COMMON-10-8 토스트는 5초 뒤에 사라진다', async ({ page }) => {
  await page.clock.install()
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).click()
  await expect(getToast(page)).toBeVisible()

  await page.clock.fastForward(4000)
  await expect(getToast(page)).toBeVisible()
  await page.clock.fastForward(1000)
  await expect(getToast(page)).toHaveCount(0)
})

test('COMMON-10-8 마우스나 포커스가 올라가 있는 동안에는 토스트가 남아 있다', async ({
  page,
}) => {
  await page.clock.install()
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).click()

  await getToast(page).hover()
  await page.clock.fastForward(20_000)
  await expect(getToast(page)).toBeVisible()
  await page.keyboard.press('F6')
  await page.keyboard.press('Tab')
  await page.mouse.move(0, 0)
  await page.clock.fastForward(20_000)
  await expect(getToast(page)).toBeVisible()

  await page.keyboard.press('F6')
  await expect(getHeart(page, 1)).toBeFocused()
  await page.clock.fastForward(5000)
  await expect(getToast(page)).toHaveCount(0)
})

test('COMMON-10-10 두 권의 찜을 잇달아 저장하지 못하면 토스트는 하나만 보이고 나중에 실패한 책의 안내로 바뀐다', async ({
  page,
}) => {
  await page.clock.install()
  await slowDownSaving(page, [
    { method: 'put', bookKey: '하루키-1' },
    { method: 'put', bookKey: '하루키-2' },
  ])
  await openBooks(page)

  await getHeart(page, 1).click()
  await expect(getToast(page)).toContainText("'하루키 1권' 책을 찜하지 못했어요")
  await page.clock.fastForward(4000)
  await getHeart(page, 2).click()
  await expect(getToast(page)).toContainText("'하루키 2권' 책을 찜하지 못했어요")
  await expect(getToast(page)).toHaveCount(1)

  // 바뀐 안내도 5초 동안 보이고, `다시 시도`는 나중에 실패한 책을 저장한다.
  await page.clock.fastForward(4000)
  await getToastRetry(page).click()
  await expectFavorite(getHeart(page, 2), true)
  await expectFavorite(getHeart(page, 1), false)
})

test('COMMON-11-2 찜을 해제하지 못하면 채워진 하트로 돌아가고 책 제목이 있는 토스트가 보인다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'delete', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).click()
  await page.waitForTimeout(600)

  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), false)
  await expect(getToast(page)).toContainText("'하루키 1권'의 찜을 해제하지 못했어요")
  await expect(getToastRetry(page)).toBeVisible()
  await expectFavorite(getHeart(page, 1), true)
})

test('내가 찜한 책에서 해제하지 못하면 토스트가 보이고, 다시 시도하면 목록에서 빠진다', async ({
  page,
}) => {
  await slowDownSaving(page, [{ method: 'delete', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).click()
  await page.waitForTimeout(600)
  await openFavorites(page)

  await getFavoriteBooks(page).getByRole('button', { name: '찜하기' }).click()
  await expect(getToast(page)).toContainText("'하루키 1권'의 찜을 해제하지 못했어요")
  await expect(getFavoriteBooks(page)).toHaveCount(1)

  await getToastRetry(page).click()
  await expect(getFavoriteBooks(page)).toHaveCount(0)
  await page.waitForTimeout(600)
  await page.reload()
  await expect(page.getByText('찜한 책이 없습니다.')).toBeVisible()
})

test('먼저 누른 것만 저장하지 못하면 토스트가 보이지 않는다', async ({ page }) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)
  for (const state of [true, false, true]) {
    await getHeart(page, 1).click()
    await expectFavorite(getHeart(page, 1), state)
  }
  await page.waitForTimeout(1500)
  await expect(getToast(page)).toHaveCount(0)
  await expectFavorite(getHeart(page, 1), true)
})

test('인터넷이 끊긴 채 찜해도 저장되고 토스트가 보이지 않는다', async ({ page }) => {
  await openBooks(page)
  await page.context().setOffline(true)
  await getHeart(page, 1).click()
  await expectFavorite(getHeart(page, 1), true)
  await page.waitForTimeout(1000)
  await expect(getToast(page)).toHaveCount(0)

  await page.context().setOffline(false)
  await page.reload()
  await expectFavorite(getHeart(page, 1), true)
})

test('키보드로 토스트의 다시 시도를 누를 수 있다', async ({ page }) => {
  await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
  await openBooks(page)
  await getHeart(page, 1).focus()
  await page.keyboard.press('Enter')
  await expect(getToast(page)).toBeVisible()

  await page.keyboard.press('F6')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(getToastRetry(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expectFavorite(getHeart(page, 1), true)
  await expect(getHeart(page, 1)).toBeFocused()
})

for (const width of [1440, 390, 320]) {
  test(`화면 폭 ${width}px에서 토스트는 아래 가운데에 보이고, 긴 제목도 전부 보이며 화면을 밀지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.clock.install()
    await slowDownSaving(page, [
      { method: 'put', bookKey: '하루키-1' },
      { method: 'put', bookKey: '하루키-2' },
    ])
    await openBooks(page, {
      title: `Pneumonoultramicroscopicsilicovolcanoconiosis ${'긴 제목 '.repeat(12)}끝`,
    })
    const list = await readBox(getBooks(page).first())
    const pageSize = () =>
      page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return { scrollWidth, scrollHeight }
      })
    const before = await pageSize()

    const expectPlaced = async () => {
      const box = await readBox(getToast(page))
      expect(box.y + box.height).toBe(800 - 24)
      expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0)
      expect(box.width).toBeLessThanOrEqual(Math.min(480, width - 32))
      return box
    }

    await getHeart(page, 2).click()
    await expect(getToast(page)).toBeVisible()
    const short = await expectPlaced()
    await expect(getToast(page)).toHaveCSS('background-color', TOAST_BLACK)
    await expect(getToastRetry(page)).toHaveCSS('color', WHITE)
    expect((await readBox(getToastRetry(page))).height).toBeGreaterThanOrEqual(24)

    await getHeart(page, 1).click()
    await expect(getToast(page)).toContainText("끝' 책을 찜하지 못했어요")
    const long = await expectPlaced()
    expect(long.width).toBe(Math.min(480, width - 32))
    expect(long.height).toBeGreaterThan(short.height)

    expect(await readBox(getBooks(page).first())).toEqual(list)
    expect(await pageSize()).toEqual(before)
    await page.clock.fastForward(5000)
    await expect(getToast(page)).toHaveCount(0)
    expect(await readBox(getBooks(page).first())).toEqual(list)
    expect(await pageSize()).toEqual(before)
  })
}

for (const width of [390, 320]) {
  test(`COMMON-10-12 화면 폭 ${width}px에서 펼친 책의 버튼이 화면 아래에 붙어 있어도 토스트와 버튼을 모두 누를 수 있다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await slowDownSaving(page, [{ method: 'put', bookKey: '하루키-1' }])
    await openBooks(page)
    const book = getBooks(page).first()
    const detailButton = book.getByRole('button', { name: '상세보기' })
    const buyLink = book.getByRole('link', { name: '구매하기' })
    await detailButton.click()
    await getHeart(page, 1).click()
    await expect(getToast(page)).toBeVisible()

    // 마우스를 올려 두면 토스트가 사라지지 않는다.
    await getToast(page).hover()
    const readBottom = async () => {
      const { y, height } = await readBox(getToast(page))
      return y + height
    }
    expect((await readBox(detailButton)).y - (await readBottom())).toBe(16)
    // trial은 다른 것에 가려져 있으면 실패하고, 누르지는 않는다.
    await buyLink.click({ trial: true })
    await detailButton.click({ trial: true })

    // 버튼이 붙어 있지 않으면 원래 자리에 보인다.
    await getBooks(page)
      .nth(1)
      .evaluate((item) => item.scrollIntoView())
    await expect.poll(readBottom).toBe(800 - 24)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(readBottom).toBe(800 - 80)

    await getToastRetry(page).click()
    await expectFavorite(getHeart(page, 1), true)
    await detailButton.click()
    await expect(detailButton).toHaveAttribute('aria-expanded', 'false')
  })
}
