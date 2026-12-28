import { cva } from 'class-variance-authority'

// 작은 하트는 16px이라 누르는 영역만 왼쪽과 아래로 24px까지 넓힌다.
export const favoriteButtonVariants = cva('absolute items-start justify-end', {
  variants: {
    isLarge: {
      true: 'top-8 right-8',
      false: 'top-0 right-0',
    },
  },
})

export const heartVariants = cva('', {
  variants: {
    isLarge: {
      true: 'size-24',
      false: 'size-16',
    },
    isFavorite: {
      true: 'text-favorite',
      false: 'text-favorite-empty',
    },
  },
})
