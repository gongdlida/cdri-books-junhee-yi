import { cva } from 'class-variance-authority'

export const inputVariants = cva('flex w-full cursor-text items-center', {
  variants: {
    variant: {
      round:
        'min-h-control-lg gap-11 rounded-full bg-secondary pr-20 pl-10 text-body-md-regular',
      underline:
        'min-h-control-sm gap-8 border-b border-primary px-10 text-body-sm-regular',
    },
    /** 오른쪽 끝에 겹쳐 놓을 버튼의 자리를 비운다 */
    hasButton: { true: 'pr-57' },
  },
  defaultVariants: { variant: 'round' },
})
