import { cva } from 'class-variance-authority'

export const inputVariants = cva(
  'flex w-full cursor-text items-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
  {
    variants: {
      variant: {
        round:
          'min-h-control-lg gap-11 rounded-full bg-secondary px-10 text-body-md-regular',
        underline:
          'min-h-control-sm gap-8 border-b border-primary px-10 text-body-sm-regular',
      },
    },
    defaultVariants: { variant: 'round' },
  },
)
