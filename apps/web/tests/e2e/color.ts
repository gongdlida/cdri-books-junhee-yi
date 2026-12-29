import type { Page } from '@playwright/test'

/** 브라우저는 색을 `rgb(…)`로 돌려준다. `#`으로 적은 색을 같은 모양으로 바꾼다. */
const toRgb = (hex: string) => {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return `rgb(${channels.join(', ')})`
}

// TODO: 팔레트(theme.css)의 값을 쓰도록 바꾼다.
export const BLUE = toRgb('#4880ee')
export const LIGHT_GREY = toRgb('#f2f4f6')
export const SUBTITLE_GREY = toRgb('#8d94a0')
export const HISTORY_HOVER = 'rgb(210 214 218 / 50%)'
export const FAVORITE_RED = toRgb('#e84118')
export const FAVORITE_EMPTY = 'rgb(34 34 34 / 45%)'
export const WHITE = toRgb('#ffffff')
export const TOAST_BLACK = toRgb('#222222')

/** 흰 바탕에 칠했을 때 보이는 색을 읽는다. 투명도가 있으면 브라우저가 다른 모양으로 적어 글자로는 비교할 수 없다. */
export const paintOnWhite = (page: Page, color: string) =>
  page.evaluate((painted) => {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('색을 읽을 수 없습니다.')
    for (const layer of ['white', painted]) {
      context.fillStyle = layer
      context.fillRect(0, 0, 1, 1)
    }
    return [...context.getImageData(0, 0, 1, 1).data].join()
  }, color)
