import { Button as BaseButton } from '@base-ui/react/button'
import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '../../lib/cn'
import { buttonVariants } from './button.variants'

export { buttonVariants }

type ButtonProps = Omit<ComponentProps<typeof BaseButton>, 'className'> &
  VariantProps<typeof buttonVariants> & { className?: string }

export const Button = ({ variant, size, className, ...props }: ButtonProps) => {
  return (
    <BaseButton {...props} className={cn(buttonVariants({ variant, size }), className)} />
  )
}
