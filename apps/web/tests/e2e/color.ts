/** 브라우저는 색을 `rgb(…)`로 돌려준다. `#`으로 적은 색을 같은 모양으로 바꾼다. */
const toRgb = (hex: string) => {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  return `rgb(${channels.join(', ')})`
}

// TODO: 팔레트(theme.css)의 값을 쓰도록 바꾼다.
export const BLUE = toRgb('#4880ee')
export const LIGHT_GREY = toRgb('#f2f4f6')
export const FAVORITE_RED = toRgb('#e84118')
export const FAVORITE_EMPTY = 'rgb(34 34 34 / 45%)'
export const WHITE = toRgb('#ffffff')
export const TOAST_BLACK = toRgb('#222222')
