import { cva } from 'class-variance-authority'

export const pageButtonVariants = cva(
  'min-h-control-sm min-w-control-sm cursor-pointer rounded-lg px-4 text-body-md-regular not-data-disabled:hover:opacity-80 data-disabled:cursor-not-allowed data-disabled:opacity-40',
  {
    variants: {
      current: { true: 'text-accent', false: 'text-secondary' },
    },
    defaultVariants: { current: false },
  },
)
