import { expect } from '@playwright/test'
import type { Locator } from '@playwright/test'

import { LIGHT_GREY, SUBTITLE_GREY } from '@/tests/e2e/color'

/** 표지는 옆의 제목이 뜻을 전하는 그림이라 이름이 없다. */
export const getCover = (book: Locator) => book.getByRole('presentation')

export type Box = { x: number; y: number; width: number; height: number }

export const readBox = async (locator: Locator) => {
  const box = await locator.boundingBox()
  if (!box) throw new Error('화면에 보이지 않습니다.')
  return box
}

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
