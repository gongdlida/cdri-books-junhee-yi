import { expect, test } from '@playwright/test'
import type { Locator, Page, Route } from '@playwright/test'

import {
  createGate,
  expectDefaultCover,
  getBook,
  getBooks,
  getCover,
  getExpandButton,
  openTenBooks,
  readCoverBox,
  readCoverPixels,
  waitForMotion,
} from '@/tests/e2e/book/helper'
import { readBox } from '@/tests/e2e/helper'
import type { Box } from '@/tests/e2e/helper'

const ORIGINAL_ADDRESS = 'https://original.example/1.svg'

/** 작은 그림과 원본을 색으로 구분한다. */
const SMALL = 'rgb(255, 0, 0)'
const ORIGINAL = 'rgb(0, 0, 255)'

const createSvg = (color: string, width: number, height: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`

const createPicture = (color: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(createSvg(color, width, height))}`

/** 실제 표지처럼 픽셀로 된 그림이다. corners는 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래 끝에 작게 칠하는 색이다. */
const createPng = (
  page: Page,
  color: string,
  { width, height }: { width: number; height: number },
  corners: string[] = [],
) =>
  page.evaluate(
    ({ color, width, height, corners }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      const context = canvas.getContext('2d')
      if (!context) throw new Error('그림을 만들 수 없습니다.')
      context.fillStyle = color
      context.fillRect(0, 0, width, height)
      corners.forEach((corner, index) => {
        context.fillStyle = corner
        const left = index % 2 === 0 ? 0 : width * 0.9
        const top = index < 2 ? 0 : height * 0.9
        context.fillRect(left, top, width * 0.1, height * 0.1)
      })
      return canvas.toDataURL()
    },
    { color, width, height, corners },
  )

/** 원본의 주소가 있는 책을 연다. 원본을 요청할 때마다 기록한다. */
const openBookWithOriginal = async (
  page: Page,
  replyOriginal: (route: Route) => Promise<void>,
  thumbnail = createPicture(SMALL, 120, 174),
) => {
  const requests: string[] = []
  await page.route(ORIGINAL_ADDRESS, (route) => {
    requests.push(route.request().url())
    return replyOriginal(route)
  })
  await openTenBooks(page, { thumbnail, originalCover: ORIGINAL_ADDRESS })
  return requests
}

const replyPicture = (route: Route) =>
  route.fulfill({ contentType: 'image/svg+xml', body: createSvg(ORIGINAL, 458, 664) })

/** 표지 자리의 가운데와 왼쪽 위아래 모서리의 색을 읽는다. */
const readCoverColors = async (book: Locator, coverBox: Box) => {
  const { width, height } = coverBox
  const read = await readCoverPixels(book, coverBox)
  return [...new Set([read(width / 2, height / 2), read(2, 2), read(2, height - 2)])]
}

/** 표지 자리에서 그 색이 칠해진 크기와 자리를 읽는다. */
const readPaintedArea = async (book: Locator, coverBox: Box, color: string) => {
  const { width, height } = coverBox
  const read = await readCoverPixels(book, coverBox)
  const columns = Array.from({ length: width }, (_, x) => read(x, height / 2))
  const rows = Array.from({ length: height }, (_, y) => read(width / 2, y))
  const [left, top] = [columns.indexOf(color), rows.indexOf(color)]
  return {
    left,
    top,
    width: columns.lastIndexOf(color) - left + 1,
    height: rows.lastIndexOf(color) - top + 1,
  }
}

/** 보이는 표지를 그림으로 찍어, 칠해진 폭과 높이, 왼쪽의 빈 폭, 오른쪽 아래 모서리의 색을 읽는다. */
const readPaintedCover = async (cover: Locator) => {
  const data = (await cover.screenshot()).toString('base64')
  return cover.evaluate(async (_, png) => {
    const image = new Image()
    image.src = `data:image/png;base64,${png}`
    await image.decode()
    const { width, height } = image
    const context = Object.assign(document.createElement('canvas'), {
      width,
      height,
    }).getContext('2d')
    if (!context) throw new Error('그림을 읽을 수 없습니다.')
    context.drawImage(image, 0, 0)
    const read = (x: number, y: number) =>
      context.getImageData(x, y, 1, 1).data.slice(0, 3).join()
    const countBlack = (colors: string[]) =>
      colors.filter((color) => color === '0,0,0').length
    const row = Array.from({ length: width }, (_, x) => read(x, height / 2))
    const [left, paintedWidth] = [row.indexOf('0,0,0'), countBlack(row)]
    const center = left + paintedWidth / 2
    return {
      left,
      width: paintedWidth,
      height: countBlack(Array.from({ length: height }, (_, y) => read(center, y))),
      corner: read(width - 1, height - 1),
    }
  }, data)
}

for (const { name, size, painted } of [
  { name: '가로로 긴', size: [200, 100], painted: { width: 48, height: 24 } },
  { name: '세로로 긴', size: [100, 400], painted: { width: 17, height: 68 } },
]) {
  test(`COMMON-14-3 ${name} 표지도 잘리지 않고 전체가 보인다`, async ({ page }) => {
    const [width, height] = size
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%"/></svg>`
    await openTenBooks(page, {
      thumbnail: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    })
    const cover = await readPaintedCover(getCover(getBooks(page).first()))
    // 가장자리의 한 줄은 색이 섞일 수 있다.
    expect(Math.abs(cover.width - painted.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(cover.height - painted.height)).toBeLessThanOrEqual(1)
    // 남는 자리는 불러오지 못한 표지와 달리 회색이 아니다.
    expect(cover.corner).toBe('255,255,255')
  })
}

for (const { name, size, painted } of [
  { name: '가로로 긴', size: [200, 100], painted: { width: 193, height: 97 } },
  { name: '세로로 긴', size: [100, 400], painted: { width: 70, height: 280 } },
]) {
  test(`COMMON-14-3 펼친 책의 ${name} 표지도 잘리지 않고 전체가 보인다`, async ({
    page,
  }) => {
    const [width, height] = size
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%"/></svg>`
    await openTenBooks(page, {
      thumbnail: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    })
    await getExpandButton(getBooks(page).first()).click()
    await waitForMotion(getBooks(page).first())
    const cover = await readPaintedCover(getCover(getBooks(page).first()))
    expect(Math.abs(cover.width - painted.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(cover.height - painted.height)).toBeLessThanOrEqual(1)
    expect(cover.corner).toBe('255,255,255')
  })
}

for (const { name, size } of [
  { name: '가로로 긴', size: { width: 200, height: 100 } },
  { name: '세로로 긴', size: { width: 100, height: 400 } },
]) {
  test(`COMMON-14-3 펼친 책의 ${name} 원본도 잘리지 않고 전체가 보인다`, async ({
    page,
  }) => {
    const corners = [
      'rgb(0, 128, 0)',
      'rgb(128, 0, 128)',
      'rgb(0, 0, 0)',
      'rgb(0, 128, 128)',
    ]
    await openTenBooks(page, {
      thumbnail: await createPng(page, SMALL, { width: 120, height: 174 }),
      originalCover: await createPng(page, ORIGINAL, size, corners),
    })
    const book = getBooks(page).first()
    await getExpandButton(book).click()
    await waitForMotion(book)
    // 작은 그림 위에 원본이 보일 때까지 기다린다.
    await expect(getCover(book)).toHaveCount(2)
    const read = await readCoverPixels(book, await readCoverBox(getCover(book).first()))
    // 그림의 네 모서리에만 있는 색이라, 잘리면 보이지 않는다.
    expect([read(2, 2), read(190, 2), read(2, 277), read(190, 277)]).toEqual(corners)
  })
}

for (const width of [1440, 390]) {
  test(`화면 폭 ${width}px에서 펼친 표지는 왼쪽 끝부터 보이고, 좁은 화면에서는 글과 왼쪽 끝이 같다`, async ({
    page,
  }) => {
    // Kakao의 표지와 크기가 같다.
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="174"><rect width="100%" height="100%"/></svg>'
    await page.setViewportSize({ width, height: 900 })
    await openTenBooks(page, {
      thumbnail: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    })
    const cover = getCover(getBooks(page).first())
    await getExpandButton(getBooks(page).first()).click()
    await waitForMotion(getBooks(page).first())
    // 가장자리의 한 줄은 색이 섞일 수 있다.
    expect([0, 1]).toContain((await readPaintedCover(cover)).left)
    if (width < 768) {
      expect((await readBox(cover)).x).toBe(
        (await readBox(getBook(page, '하루키 1권'))).x,
      )
    }
  })
}

for (const { name, thumbnail } of [
  { name: '표지가 없는', thumbnail: null },
  { name: '표지를 불러오지 못한', thumbnail: '/no-such-cover.png' },
]) {
  test(`COMMON-14-10 ${name} 책은 깨진 그림 없이 같은 크기의 기본 표지가 보인다`, async ({
    page,
  }) => {
    await openTenBooks(page, { thumbnail })
    const [missing, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    await expect(getCover(loaded)).toBeVisible()

    const cover = await expectDefaultCover(missing, loaded)
    expect(cover).toMatchObject({ width: 48, height: 68 })
    expect((await readBox(missing)).height).toBe((await readBox(loaded)).height)
    const title = await readBox(getBook(page, '하루키 1권'))
    expect(title.x).toBe((await readBox(getBook(page, '하루키 2권'))).x)
  })

  test(`COMMON-14-11 ${name} 책을 펼치면 큰 표지와 같은 크기의 기본 표지가 보인다`, async ({
    page,
  }) => {
    await openTenBooks(page, { thumbnail })
    const [missing, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    for (const book of [missing, loaded]) {
      await getExpandButton(book).click()
      await waitForMotion(book)
    }

    const cover = await expectDefaultCover(missing, loaded)
    expect(cover).toMatchObject({ width: 193, height: 280 })
  })
}

/** 첫 책의 표지 자리에 한 색만 보일 때까지 기다린다. */
const expectCover = async (page: Page, color: string, size: Partial<Box>) => {
  const book = getBooks(page).first()
  const box = await readCoverBox(getCover(book).first())
  expect(box).toMatchObject(size)
  await expect.poll(() => readCoverColors(book, box)).toEqual([color])
}

const SMALL_SIZE = { width: 48, height: 68 }
const LARGE_SIZE = { width: 193, height: 280 }

test('COMMON-14-4 책을 펼치면 표지가 원본으로 보이고, 접으면 작은 그림으로 보인다', async ({
  page,
}) => {
  await openBookWithOriginal(page, replyPicture)
  const button = getExpandButton(getBooks(page).first())
  await expectCover(page, SMALL, SMALL_SIZE)

  await button.click()
  await expectCover(page, ORIGINAL, LARGE_SIZE)
  await button.click()
  await expectCover(page, SMALL, SMALL_SIZE)
  await button.click()
  await expectCover(page, ORIGINAL, LARGE_SIZE)
})

test('COMMON-14-5 원본의 주소를 알 수 없는 책을 펼치면 작은 그림이 보인다', async ({
  page,
}) => {
  await openTenBooks(page, {
    thumbnail: createPicture(SMALL, 120, 174),
    originalCover: null,
  })
  await getExpandButton(getBooks(page).first()).click()
  await expectCover(page, SMALL, LARGE_SIZE)
})

test('COMMON-14-5 원본을 불러오지 못한 책을 펼치면 작은 그림이 보인다', async ({
  page,
}) => {
  await openBookWithOriginal(page, (route) => route.fulfill({ status: 404 }))
  const failed = page.waitForResponse(ORIGINAL_ADDRESS)
  await getExpandButton(getBooks(page).first()).click()
  await (await failed).finished()
  await expectCover(page, SMALL, LARGE_SIZE)
  await expect(getCover(getBooks(page).first())).toHaveCount(1)
})

test('COMMON-14-11 원본과 작은 그림을 모두 불러오지 못한 책을 펼치면 큰 표지와 같은 크기의 기본 표지가 보인다', async ({
  page,
}) => {
  await openBookWithOriginal(
    page,
    (route) => route.fulfill({ status: 404 }),
    '/no-such-cover.png',
  )
  const [broken, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  const failed = page.waitForResponse(ORIGINAL_ADDRESS)
  await getExpandButton(broken).click()
  await (await failed).finished()
  await waitForMotion(broken)
  await getExpandButton(loaded).click()
  await waitForMotion(loaded)

  expect(await expectDefaultCover(broken, loaded)).toMatchObject(LARGE_SIZE)
})

test('COMMON-14-7 책을 펼치기 전에는 원본을 받지 않는다', async ({ page }) => {
  const requests = await openBookWithOriginal(page, replyPicture)
  await expectCover(page, SMALL, SMALL_SIZE)
  await getExpandButton(getBooks(page).nth(1)).click()
  await page.waitForLoadState('networkidle')
  expect(requests).toEqual([])

  await getExpandButton(getBooks(page).first()).click()
  await expectCover(page, ORIGINAL, LARGE_SIZE)
  expect(requests).toEqual([ORIGINAL_ADDRESS])
})

test('COMMON-14-8 원본을 받는 동안 큰 표지 자리에 작은 그림이 보인다', async ({
  page,
}) => {
  const { opened, open } = createGate()
  await openBookWithOriginal(page, async (route) => {
    await opened
    await replyPicture(route)
  })
  const requested = page.waitForRequest(ORIGINAL_ADDRESS)
  await getExpandButton(getBooks(page).first()).click()
  await requested
  await expectCover(page, SMALL, LARGE_SIZE)

  open()
  await expectCover(page, ORIGINAL, LARGE_SIZE)
})

for (const { name, size } of [
  { name: '정사각형', size: { width: 400, height: 400 } },
  { name: '가로로 긴', size: { width: 600, height: 330 } },
]) {
  for (const width of [1440, 320]) {
    test(`COMMON-14-9 화면 폭 ${width}px에서 큰 표지가 ${name} 원본으로 바뀌어도 크기와 자리가 그대로다`, async ({
      page,
    }) => {
      const original = await createPng(page, ORIGINAL, size)
      const { opened, open } = createGate()
      await page.setViewportSize({ width, height: 900 })
      await openBookWithOriginal(
        page,
        async (route) => {
          await opened
          const body = Buffer.from(original.split(',')[1] ?? '', 'base64')
          await route.fulfill({ contentType: 'image/png', body })
        },
        await createPng(page, SMALL, { width: 120, height: 174 }),
      )
      const book = getBooks(page).first()
      await getExpandButton(book).click()
      await expectCover(page, SMALL, LARGE_SIZE)
      const box = await readCoverBox(getCover(book).first())
      const before = await readPaintedArea(book, box, SMALL)
      expect(before).toEqual({ left: 0, top: 0, width: 193, height: 280 })

      open()
      await expectCover(page, ORIGINAL, LARGE_SIZE)
      expect(await readPaintedArea(book, box, ORIGINAL)).toEqual(before)
    })
  }
}
