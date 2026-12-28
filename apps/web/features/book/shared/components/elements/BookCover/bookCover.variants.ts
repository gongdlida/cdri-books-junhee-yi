import { cva } from 'class-variance-authority'

export const coverVariants = cva('relative shrink-0', {
  variants: {
    isLarge: {
      // Kakao의 표지는 모두 120×174px이다. 칸의 비율이 다르면 위에 겹친 하트가 그림 밖으로 나간다.
      true: 'aspect-120/174 w-full max-w-193',
      false: 'aspect-48/68 w-48',
    },
  },
})
