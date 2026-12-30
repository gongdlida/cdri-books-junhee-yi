import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-4 rounded-lg text-center whitespace-nowrap not-data-disabled:hover:opacity-80 data-disabled:cursor-not-allowed data-disabled:opacity-40',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-inverse',
        primaryOutline: 'border border-primary bg-page text-accent',
        secondary: 'bg-secondary text-secondary',
        outline: 'border border-secondary text-subtitle',
        text: 'text-subtitle',
      },
      size: {
        xs: 'min-h-24 min-w-24 text-body-md-regular',
        sm: 'min-h-control-sm px-10 text-body-sm-regular',
        md: 'min-h-control-md px-20 text-body-md-regular',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)
