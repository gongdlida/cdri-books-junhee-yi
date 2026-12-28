import { cva } from 'class-variance-authority'

export const coverVariants = cva('relative shrink-0', {
  variants: {
    isLarge: {
      true: 'aspect-3/4 w-full max-w-210',
      false: 'aspect-48/68 w-48',
    },
  },
})

export const pictureVariants = cva('object-contain', {
  variants: {
    isLarge: {
      true: 'object-left',
    },
  },
})
