import { expect, test } from '@playwright/test'
import type { Locator, Page, Route } from '@playwright/test'

import type { Book } from '@/server/book/search/book-list/contract'
import { createBooks, createGate, mockBookList } from '@/tests/e2e/book-list-api'
import { LIGHT_GREY } from '@/tests/e2e/color'
import { getBook, getBooks, getPageButton, search } from '@/tests/e2e/screen'

/** 시계를 멈춰 둘 시각 */
const RECEIVED_AT = new Date('2026-01-01T00:00:00Z').getTime()

/** 첫 책의 값만 바꾼 검색 결과를 연다. */
const openBooks = async (page: Page, changed: Partial<Book> = {}) => {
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

const getBuyLink = (book: Locator) => book.getByRole('link', { name: '구매하기' })

const getDetailButton = (book: Locator) => book.getByRole('button', { name: '상세보기' })

/** 펼치거나 접는 움직임이 끝날 때까지 기다린다. */
const waitForMotion = (book: Locator) =>
  book.evaluate((item) =>
    Promise.all(item.getAnimations().map(({ finished }) => finished)),
  )

/** 첫 책의 책 소개다. */
const getIntroduction = (page: Page) => page.getByText('하루키 1권의 책 소개')

const expectNoHorizontalScroll = async (page: Page, width: number) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width)

/** 표지는 옆의 제목이 뜻을 전하는 그림이라 이름이 없다. */
const getCover = (book: Locator) => book.getByRole('presentation')

type Box = { x: number; y: number; width: number; height: number }

const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

/** 표지의 자리를 읽는다. 펼친 표지의 높이는 279.85px이고 화면에는 280줄로 칠해진다. */
const readCoverBox = async (cover: Locator) => {
  const box = await readBox(cover)
  return { ...box, height: Math.round(box.height) }
}

test('COMMON-06-1 구매하기를 누르면 새 탭에 도서 링크가 열리고 기존 탭은 그대로다', async ({
  page,
}) => {
  const url = 'https://book.example/detail?id=1'
  await page
    .context()
    .route('https://book.example/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    )
  await openBooks(page, { url })
  const address = page.url()

  const opened = page.context().waitForEvent('page')
  await getBuyLink(getBooks(page).first()).click()
  await expect(await opened).toHaveURL(url)
  await expect(page).toHaveURL(address)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
})

test('APP-04-1 금액에 천 단위 쉼표와 원을 붙인다', async ({ page }) => {
  await openBooks(page, { price: 12000, salePrice: null })
  await expect(
    getBooks(page).first().getByText('12,000원', { exact: true }),
  ).toBeVisible()
})

test('COMMON-09-1 접힌 책에는 할인가가 보이고, 할인가가 없으면 정가가 보인다', async ({
  page,
}) => {
  await openBooks(page, { price: 20000, salePrice: null })
  await expect(getBooks(page).nth(0).getByText(/원$/)).toHaveText('20,000원')
  await expect(getBooks(page).nth(1).getByText(/원$/)).toHaveText('13,300원')
})

for (const salePrice of [0, -1, 20000, 20001]) {
  test(`COMMON-08-1 정가가 20000원이고 할인가가 ${salePrice}이면 할인가가 보이지 않는다`, async ({
    page,
  }) => {
    await openBooks(page, { price: 20000, salePrice })
    await expect(getBooks(page).first().getByText(/원$/)).toHaveText('20,000원')
  })
}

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
  await openBooks(page, { thumbnail, originalCover: ORIGINAL_ADDRESS })
  return requests
}

const replyPicture = (route: Route) =>
  route.fulfill({ contentType: 'image/svg+xml', body: createSvg(ORIGINAL, 458, 664) })

/** 책을 그림으로 찍어, 표지 자리의 색을 왼쪽 위를 기준으로 읽는 함수를 준다. */
const readCoverPixels = async (book: Locator, coverBox: Box) => {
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
    await openBooks(page, {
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
    await openBooks(page, {
      thumbnail: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    })
    await getDetailButton(getBooks(page).first()).click()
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
    await openBooks(page, {
      thumbnail: await createPng(page, SMALL, { width: 120, height: 174 }),
      originalCover: await createPng(page, ORIGINAL, size, corners),
    })
    const book = getBooks(page).first()
    await getDetailButton(book).click()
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
    await openBooks(page, {
      thumbnail: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    })
    const cover = getCover(getBooks(page).first())
    await getDetailButton(getBooks(page).first()).click()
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

test('COMMON-14-2 표지를 불러오지 못한 책을 펼쳐도 큰 표지와 같은 크기의 빈 칸이 보인다', async ({
  page,
}) => {
  await openBooks(page, { thumbnail: '/no-such-cover.png' })
  const [broken, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  for (const book of [broken, loaded]) {
    await getDetailButton(book).click()
    await waitForMotion(book)
  }
  await expect(getCover(broken)).toHaveCount(0)

  const cover = await readCoverBox(getCover(loaded))
  expect(cover).toMatchObject({ width: 193, height: 280 })
  // 빈 칸은 이름도 글자도 없어, 다른 책의 표지와 같은 자리의 색으로 찾는다.
  const { y: top } = await readBox(loaded)
  const corners = [1, 192].flatMap((x) =>
    [1, 279].map((y) => ({ x: cover.x + x, y: cover.y - top + y })),
  )
  const colors = await broken.evaluate(
    (item, points) =>
      points.map(({ x, y }) => {
        const found = document.elementFromPoint(x, item.getBoundingClientRect().y + y)
        return found && getComputedStyle(found).backgroundColor
      }),
    corners,
  )
  expect(colors).toEqual(corners.map(() => LIGHT_GREY))
})

test('COMMON-14-2 표지를 불러오지 못하면 깨진 그림 없이 같은 크기의 빈 칸이 보인다', async ({
  page,
}) => {
  await openBooks(page, { thumbnail: '/no-such-cover.png' })
  const [broken, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  await expect(getCover(loaded)).toBeVisible()
  await expect(getCover(broken)).toHaveCount(0)

  const cover = await readBox(getCover(loaded))
  expect(cover).toMatchObject({ width: 48, height: 68 })
  // 빈 칸은 이름도 글자도 없어, 다른 책의 표지와 같은 자리의 색으로 찾는다.
  const offset = cover.y - (await readBox(loaded)).y
  const corners = [1, 67].map((y) => ({ x: cover.x + 1, y: offset + y }))
  const colors = await broken.evaluate(
    (item, points) =>
      points.map(({ x, y }) => {
        const found = document.elementFromPoint(x, item.getBoundingClientRect().y + y)
        return found && getComputedStyle(found).backgroundColor
      }),
    corners,
  )
  expect(colors).toEqual([LIGHT_GREY, LIGHT_GREY])

  expect((await readBox(broken)).height).toBe((await readBox(loaded)).height)
  const title = await readBox(getBook(page, '하루키 1권'))
  expect(title.x).toBe((await readBox(getBook(page, '하루키 2권'))).x)
})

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
  const button = getDetailButton(getBooks(page).first())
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
  await openBooks(page, {
    thumbnail: createPicture(SMALL, 120, 174),
    originalCover: null,
  })
  await getDetailButton(getBooks(page).first()).click()
  await expectCover(page, SMALL, LARGE_SIZE)
})

test('COMMON-14-5 원본을 불러오지 못한 책을 펼치면 작은 그림이 보인다', async ({
  page,
}) => {
  await openBookWithOriginal(page, (route) => route.fulfill({ status: 404 }))
  const failed = page.waitForResponse(ORIGINAL_ADDRESS)
  await getDetailButton(getBooks(page).first()).click()
  await (await failed).finished()
  await expectCover(page, SMALL, LARGE_SIZE)
  await expect(getCover(getBooks(page).first())).toHaveCount(1)
})

test('COMMON-14-6 원본과 작은 그림을 모두 불러오지 못한 책을 펼치면 큰 표지와 같은 크기의 회색 빈 칸이 보인다', async ({
  page,
}) => {
  await openBookWithOriginal(
    page,
    (route) => route.fulfill({ status: 404 }),
    '/no-such-cover.png',
  )
  const [broken, loaded] = [getBooks(page).nth(0), getBooks(page).nth(1)]
  const failed = page.waitForResponse(ORIGINAL_ADDRESS)
  await getDetailButton(broken).click()
  await (await failed).finished()
  await waitForMotion(broken)
  await getDetailButton(loaded).click()
  await waitForMotion(loaded)
  await expect(getCover(broken)).toHaveCount(0)

  // 빈 칸은 이름도 글자도 없어, 다른 책의 표지와 같은 자리의 색으로 찾는다.
  const cover = await readCoverBox(getCover(loaded))
  expect(cover).toMatchObject(LARGE_SIZE)
  const top = cover.y - (await readBox(loaded)).y + (await readBox(broken)).y
  expect(await readCoverColors(broken, { ...cover, y: top })).toEqual([LIGHT_GREY])
})

test('COMMON-14-7 책을 펼치기 전에는 원본을 받지 않는다', async ({ page }) => {
  const requests = await openBookWithOriginal(page, replyPicture)
  await expectCover(page, SMALL, SMALL_SIZE)
  await getDetailButton(getBooks(page).nth(1)).click()
  await page.waitForLoadState('networkidle')
  expect(requests).toEqual([])

  await getDetailButton(getBooks(page).first()).click()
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
  await getDetailButton(getBooks(page).first()).click()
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
      await getDetailButton(book).click()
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

for (const width of [1440, 768, 390, 320]) {
  test(`COMMON-13-1 화면 폭 ${width}px에서 긴 제목은 두 줄, 긴 저자와 출판사는 각각 한 줄 말줄임으로 보이고 버튼은 밀려나지 않는다`, async ({
    page,
  }) => {
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    const author = '이름이 아주 긴 저자 '.repeat(20).trim()
    const publisher = '이름이 아주 긴 출판사 '.repeat(20).trim()
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page, { title, authors: [author], publisher })
    const [long, short] = [getBooks(page).nth(0), getBooks(page).nth(1)]

    const heading = getBook(page, title)
    expect((await readBox(heading)).height).toBe(48)
    expect(await heading.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(
      true,
    )
    for (const [longText, shortText] of [
      [long.getByText(author), short.getByText('무라카미 하루키, 양억관')],
      [long.getByText(publisher), short.getByText('민음사')],
    ] as const) {
      expect((await readBox(longText)).height).toBe((await readBox(shortText)).height)
      expect(await longText.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(
        true,
      )

      await expect(longText).toHaveCSS('text-overflow', 'ellipsis')
      // 제목이 길어도 저자와 출판사가 보여야 한다.
      expect((await readBox(longText)).width).toBeGreaterThan(80)
      // 행간보다 긴 글자의 아래쪽이 잘리지 않아야 한다.
      await expect(longText).toHaveCSS('overflow-y', 'visible')
    }
    expect(await readBox(getCover(long))).toMatchObject({ width: 48, height: 68 })

    const longLink = await readBox(getBuyLink(long))
    const shortLink = await readBox(getBuyLink(short))
    expect([longLink.x, longLink.width]).toEqual([shortLink.x, shortLink.width])
    expect(longLink.width).toBeGreaterThanOrEqual(115)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  })
}

for (const width of [1440, 768, 767, 390, 320]) {
  test(`COMMON-13-4 화면 폭 ${width}px에서 저자가 제목 아래에, 출판사가 저자 아래에 보이고 펼쳐도 같다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page)
    const book = getBooks(page).first()
    const expectOrder = async () => {
      const title = await readBox(getBook(page, '하루키 1권'))
      const author = await readBox(book.getByText('무라카미 하루키, 양억관'))
      const publisher = await readBox(book.getByText('민음사'))
      expect(author.x).toBe(title.x)
      expect(author.y).toBeGreaterThanOrEqual(title.y + title.height)
      expect(publisher.x).toBe(title.x)
      expect(publisher.y).toBeGreaterThanOrEqual(author.y + author.height)
    }

    await expectOrder()
    await getDetailButton(book).click()
    await expect(getIntroduction(page)).toBeVisible()
    await expectOrder()
  })
}

for (const width of [1440, 390, 320]) {
  test(`COMMON-13-5 화면 폭 ${width}px에서 저자가 많아 말줄임으로 보이는 책도 접힌 채로 출판사가 전부 보인다`, async ({
    page,
  }) => {
    const authors = Array.from({ length: 30 }, (_, index) => `저자 ${index + 1}`)
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page, { authors })
    const book = getBooks(page).first()
    const isCut = (text: Locator) =>
      text.evaluate((node) => node.scrollWidth > node.clientWidth)

    expect(await isCut(book.getByText(authors.join(', ')))).toBe(true)
    const publisher = book.getByText('민음사')
    await expect(publisher).toBeInViewport({ ratio: 1 })
    expect(await isCut(publisher)).toBe(false)
  })
}

test('COMMON-03-1 상세보기를 누르면 책 소개와 원가가 보인다', async ({ page }) => {
  await openBooks(page)
  const book = getBooks(page).first()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(book.getByText('원가')).toBeHidden()

  await getDetailButton(book).click()
  await expect(getIntroduction(page)).toBeVisible()
  await expect(book.getByText('원가', { exact: true })).toBeVisible()
  await expect(book.getByText('16,000원', { exact: true })).toBeVisible()
})

test('COMMON-04-1 펼친 책의 상세보기를 누르면 책 소개와 원가가 사라진다', async ({
  page,
}) => {
  await openBooks(page)
  const book = getBooks(page).first()
  await getDetailButton(book).click()
  await expect(getIntroduction(page)).toBeVisible()

  await getDetailButton(book).click()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(book.getByText('원가', { exact: true })).toBeHidden()
  await expect(book.getByText(/원$/)).toHaveText('13,300원')
})

/** 상세보기를 누르고, 화면이 그려질 때마다 책의 높이와 아래 끝의 자리를 0.5초 동안 읽는다. */
const pressAndWatch = async (book: Locator) =>
  book.evaluate(
    async (item, button) => {
      const read = () => {
        const { height, bottom } = item.getBoundingClientRect()
        return { height, bottom }
      }
      const before = read()
      // 움직임의 시각은 화면을 그리는 시각을 따르므로 그 시각에 맞춰 누른다.
      const pressedAt = await new Promise<number>(requestAnimationFrame)
      if (button instanceof HTMLElement) button.click()
      const frames: { time: number; height: number; bottom: number }[] = []
      while (performance.now() - pressedAt < 500) {
        const time = await new Promise<number>(requestAnimationFrame)
        frames.push({ time: time - pressedAt, ...read() })
      }
      return { before, frames }
    },
    await getDetailButton(book).elementHandle(),
  )

const LONG_INTRODUCTION = { contents: '하루키 1권의 책 소개 '.repeat(200).trim() }

for (const width of [1440, 390]) {
  test(`COMMON-03-2 COMMON-04-2 화면 폭 ${width}px에서 펼치고 접을 때 책의 높이가 0.2초 동안 이어서 바뀐다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await openBooks(page)
    const book = getBooks(page).first()

    const expectSmooth = async () => {
      const { before, frames } = await pressAndWatch(book)
      const last = frames.at(-1)?.height ?? 0
      const isMoving = ({ height }: { height: number }) => height !== last
      const moving = frames.filter(isMoving)
      const direction = Math.sign(last - before.height)
      const heights = [before.height, ...frames.map(({ height }) => height)]

      // 한 방향으로만 바뀌고, 처음과 끝이 아닌 높이를 여러 번 지난다.
      expect(new Set(moving.map(({ height }) => height)).size).toBeGreaterThan(2)
      for (const [index, height] of heights.slice(1).entries()) {
        expect((height - (heights[index] ?? 0)) * direction).toBeGreaterThanOrEqual(0)
      }
      expect(moving.at(-1)?.time).toBeLessThan(300)
      expect(frames[moving.length]?.time).toBeGreaterThan(199)
      return direction
    }

    expect(await expectSmooth()).toBe(1)
    expect(await expectSmooth()).toBe(-1)
  })
}

test('COMMON-03-2 COMMON-04-2 움직임 줄이기를 켜면 펼치고 접을 때 바로 바뀐다', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openBooks(page)
  for (const direction of [1, -1]) {
    const { before, frames } = await pressAndWatch(getBooks(page).first())
    const heights = [...new Set(frames.map(({ height }) => height))]
    expect(heights).toHaveLength(1)
    expect(Math.sign((heights[0] ?? 0) - before.height)).toBe(direction)
  }
})

for (const width of [390, 320]) {
  test(`COMMON-03-3 화면 폭 ${width}px에서 펼치면 스크롤하지 않아도 두 버튼이 보이고, 그 책을 지나 내려가면 따라오지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await openBooks(page, LONG_INTRODUCTION)
    const [first, second] = [getBooks(page).nth(0), getBooks(page).nth(1)]
    await getDetailButton(second).click()
    await getDetailButton(first).click()
    await waitForMotion(first)

    const expectButtonsAtBottom = async (book: Locator) => {
      for (const button of [getBuyLink(book), getDetailButton(book)]) {
        await expect(button).toBeInViewport({ ratio: 1 })
        const { y, height } = await readBox(button)
        expect(y + height).toBe(844 - 16)
      }
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await expectButtonsAtBottom(first)

    // 첫 책을 지나면 첫 책의 버튼은 그 책 안에 남고, 펼쳐 둔 다음 책의 버튼이 붙는다.
    await second.evaluate((item) =>
      window.scrollBy(0, item.getBoundingClientRect().top - 300),
    )
    await expectButtonsAtBottom(second)
    const [item, button] = [await readBox(first), await readBox(getDetailButton(first))]
    expect(item.y + item.height).toBeCloseTo(300, 0)
    expect(button.y + button.height).toBeLessThan(300)

    // 둘째 책도 지나면 아무 버튼도 따라오지 않는다.
    await getBooks(page)
      .nth(2)
      .evaluate((item) => item.scrollIntoView())
    await expect(getDetailButton(second)).not.toBeInViewport()
  })
}

for (const { name, order, scroll } of [
  { name: '책 소개를 내려 읽다가', order: 0, scroll: 700 },
  { name: '페이지의 끝까지 내려', order: 9, scroll: 100_000 },
]) {
  test(`COMMON-04-3 화면 폭 390px에서 ${name} 접어도 그 책이 화면에 보이고 화면이 튀지 않는다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 600 })
    await openBooks(page, order === 0 ? LONG_INTRODUCTION : {})
    const book = getBooks(page).nth(order)
    await getDetailButton(book).click()
    await waitForMotion(book)
    await page.evaluate((top) => window.scrollBy(0, top), scroll)
    expect((await readBox(book)).y).toBeLessThan(0)

    const { before, frames } = await pressAndWatch(book)
    await expect(book).toBeInViewport({ ratio: 1 })
    // 책의 아래 끝과 그다음에 오는 책이 보이던 자리에서 위로만 올라온다.
    const bottoms = [before.bottom, ...frames.map(({ bottom }) => bottom)]
    for (const [index, bottom] of bottoms.slice(1).entries()) {
      expect(bottom).toBeLessThanOrEqual((bottoms[index] ?? 0) + 1)
    }
  })
}

test('펼친 상태를 화면 낭독기에 알리고 화살표가 위아래로 바뀐다', async ({ page }) => {
  await openBooks(page)
  const button = getDetailButton(getBooks(page).first())
  /** 그림이 위아래로 뒤집혔으면 음수다. */
  const readArrow = () =>
    button.evaluate(({ lastElementChild }) =>
      lastElementChild instanceof SVGSVGElement
        ? lastElementChild.getScreenCTM()?.d
        : undefined,
    )

  await expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(await readArrow()).toBe(1)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(await readArrow()).toBe(-1)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(await readArrow()).toBe(1)
})

test('COMMON-03-4 키보드로 펼치고 접어도 상세보기를 선택한 자리가 그대로다', async ({
  page,
}) => {
  await openBooks(page)
  const button = getDetailButton(getBooks(page).first())
  await getBuyLink(getBooks(page).first()).focus()
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(getIntroduction(page)).toBeVisible()
  await expect(button).toBeFocused()
  await page.keyboard.press('Space')
  await expect(getIntroduction(page)).toBeHidden()
  await expect(button).toBeFocused()
})

test('COMMON-05-1 한 권을 펼친 채 다른 책을 펼치면 두 권 모두 펼쳐져 있다', async ({
  page,
}) => {
  await openBooks(page)
  await getDetailButton(getBooks(page).nth(0)).click()
  await getDetailButton(getBooks(page).nth(2)).click()
  await expect(page.getByText('하루키 1권의 책 소개')).toBeVisible()
  await expect(page.getByText('하루키 3권의 책 소개')).toBeVisible()
  await expect(page.getByText(/의 책 소개$/)).toHaveCount(2)
})

test('COMMON-05-2 같은 검색어로 다시 검색해 자리가 바뀌어도 펼친 책은 펼쳐져 있다', async ({
  page,
}) => {
  await mockBookList(page, (request, attempt) => {
    const { books, ...rest } = createBooks({ ...request, totalCount: 10 })
    return { ...rest, books: attempt === 1 ? books : [...books].reverse() }
  })
  await page.clock.setFixedTime(RECEIVED_AT)
  await page.goto('/?query=하루키')
  await getDetailButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  // 5초가 지나지 않으면 다시 불러오지 않는다.
  await search(page, '하루키')
  await expect(page).toHaveURL(/page=1/)
  await expect(getIntroduction(page)).toBeVisible()

  await page.clock.setFixedTime(RECEIVED_AT + 5000)
  await search(page, '하루키')
  await expect(getBooks(page).last()).toContainText('하루키 1권')
  await expect(getIntroduction(page)).toBeVisible()
  await expect(page.getByText(/의 책 소개$/)).toHaveCount(1)
})

test('COMMON-05-3 새 검색어로 검색하면 결과에 같은 책이 있어도 모두 접혀 있다', async ({
  page,
}) => {
  await mockBookList(page, ({ page: number }) =>
    createBooks({ query: '하루키', page: number, totalCount: 10 }),
  )
  await page.goto('/?query=하루키')
  await getDetailButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  await search(page, '무라카미')
  await expect(page).toHaveURL(/page=1/)
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()

  // 받아 둔 결과로 바로 돌아가도 접혀 있다.
  await getDetailButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()
  await page.goBack()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()
})

test('SEARCH-03-9 책을 펼친 채 다른 페이지로 옮겼다가 돌아오면 접혀 있다', async ({
  page,
}) => {
  await mockBookList(page, (request) => createBooks({ ...request, totalCount: 21 }))
  await page.goto('/?query=하루키')
  await getDetailButton(getBooks(page).first()).click()
  await expect(getIntroduction(page)).toBeVisible()

  await getPageButton(page, '2페이지').click()
  await expect(getBook(page, '하루키 11권')).toBeVisible()
  await getPageButton(page, '1페이지').click()
  await expect(getBook(page, '하루키 1권')).toBeVisible()
  await expect(getIntroduction(page)).toBeHidden()
  await expect(getDetailButton(getBooks(page).first())).toHaveAttribute(
    'aria-expanded',
    'false',
  )
})

test('COMMON-07-1 할인가가 없는 책을 펼치면 할인가라는 글자가 없고 원가에 취소선이 없다', async ({
  page,
}) => {
  await openBooks(page, { price: 20000, salePrice: null })
  const book = getBooks(page).first()
  await getDetailButton(book).click()
  await expect(book.getByText('원가', { exact: true })).toBeVisible()
  await expect(book.getByText('할인가')).toHaveCount(0)
  const price = book.getByText('20,000원', { exact: true })
  await expect(price).toBeVisible()
  await expect(price).toHaveCSS('text-decoration-line', 'none')
})

test('COMMON-07-3 할인가가 있는 책을 펼치면 원가에 취소선이 있고 그 아래에 할인가가 보인다', async ({
  page,
}) => {
  await openBooks(page, { price: 20000, salePrice: 18000 })
  const book = getBooks(page).first()
  await getDetailButton(book).click()
  const price = book.getByText('20,000원', { exact: true })
  const salePrice = book.getByText('18,000원', { exact: true })
  await expect(price).toHaveCSS('text-decoration-line', 'line-through')
  await expect(book.getByText('할인가', { exact: true })).toBeVisible()
  await expect(salePrice).toHaveCSS('text-decoration-line', 'none')

  const priceBox = await readBox(price)
  expect((await readBox(salePrice)).y).toBeGreaterThanOrEqual(
    priceBox.y + priceBox.height,
  )
})

for (const width of [1440, 768, 390, 320]) {
  test(`COMMON-13-2 화면 폭 ${width}px에서 긴 제목과 저자, 출판사도 펼치면 위에서부터 차례로 전부 보인다`, async ({
    page,
  }) => {
    const title = '아주 긴 책 제목 '.repeat(20).trim()
    const author = '이름이 아주 긴 저자 '.repeat(20).trim()
    const publisher = '이름이 아주 긴 출판사 '.repeat(20).trim()
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page, { title, authors: [author], publisher })
    const book = getBooks(page).first()
    await getDetailButton(book).click()
    await waitForMotion(book)

    for (const text of [
      getBook(page, title),
      book.getByText(author),
      book.getByText(publisher),
    ]) {
      expect((await readBox(text)).height).toBeGreaterThan(48)
      // 글꼴이 행간보다 커서 몇 px은 넘친다. 가려진 줄이 있으면 한 줄(22px)보다 많이 넘친다.
      const hidden = await text.evaluate((node) => ({
        height: node.scrollHeight - node.clientHeight,
        width: node.scrollWidth - node.clientWidth,
      }))
      expect(hidden.height).toBeLessThan(10)
      expect(hidden.width).toBe(0)
    }
    // 글이 길어져도 표지는 늘어나지 않고 맨 위에 있다.
    const coverBox = await readCoverBox(getCover(book))
    expect(coverBox).toMatchObject({ width: 193, height: 280 })
    expect(coverBox.y - (await readBox(book)).y).toBe(24)

    const titleBox = await readBox(getBook(page, title))
    const authorBox = await readBox(book.getByText(author))
    expect(authorBox.x).toBe(titleBox.x)
    expect(authorBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height)
    const publisherBox = await readBox(book.getByText(publisher))
    expect(publisherBox.x).toBe(titleBox.x)
    expect(publisherBox.y).toBeGreaterThanOrEqual(authorBox.y + authorBox.height)
    await expectNoHorizontalScroll(page, width)
  })
}

for (const width of [1440, 768, 390, 320]) {
  test(`화면 폭 ${width}px에서 접힌 항목의 두 버튼은 폭이 같고, 펼치면 정한 크기로 보인다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await openBooks(page)
    const book = getBooks(page).first()
    const buyBox = await readBox(getBuyLink(book))
    const detailBox = await readBox(getDetailButton(book))
    expect(buyBox.width).toBeGreaterThanOrEqual(115)
    expect(detailBox).toMatchObject({ width: buyBox.width, y: buyBox.y, height: 48 })
    expect(detailBox.x).toBeCloseTo(buyBox.x + buyBox.width + 8)

    await getDetailButton(book).click()
    await waitForMotion(book)
    await expect(getIntroduction(page)).toBeVisible()
    if (width >= 768) {
      expect(await readBox(getBuyLink(book))).toMatchObject({ width: 240, height: 48 })
      expect(await readBox(getDetailButton(book))).toMatchObject({
        width: 115,
        height: 48,
      })
      // 상세보기는 맨 위에, 금액과 구매하기는 맨 아래에 있다.
      const [item, detail, price, buy] = await Promise.all(
        [
          book,
          getDetailButton(book),
          book.getByText('원가', { exact: true }),
          getBuyLink(book),
        ].map(readBox),
      )
      expect(detail.y - item.y).toBe(26)
      expect(price.y).toBeGreaterThan(detail.y + detail.height)
      expect(buy.y).toBeGreaterThan(price.y + price.height)
      expect(item.y + item.height - (buy.y + buy.height)).toBe(41)
    } else {
      expect(await readBox(getBuyLink(book))).toMatchObject({
        width: buyBox.width,
        height: 48,
      })
    }
    await expectNoHorizontalScroll(page, width)
  })
}
