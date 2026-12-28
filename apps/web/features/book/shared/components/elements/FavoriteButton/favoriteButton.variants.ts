import { cva } from 'class-variance-authority'

// 작은 하트는 18px이라 누르는 영역만 왼쪽과 아래로 24px까지 넓힌다.
export const favoriteButtonVariants = cva('absolute items-start justify-end', {
  variants: {
    isLarge: {
      true: 'top-8 right-8',
      false: 'top-0 right-0 pt-2 pr-2',
    },
  },
})

export const heartVariants = cva('stroke-favorite', {
  variants: {
    isLarge: {
      true: 'size-24',
      false: 'size-18',
    },
    isFavorite: {
      true: 'text-favorite',
      false: 'text-favorite-empty/45',
    },
  },
})
