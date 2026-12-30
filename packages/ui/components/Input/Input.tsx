import { Input as BaseInput } from '@base-ui/react/input'
import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { inputVariants } from './input.variants'

type BaseInputProps = ComponentProps<typeof BaseInput>

type InputName =
  | {
      /** 입력창 위에 보이는 이름 */
      label: string
      'aria-label'?: never
    }
  | {
      label?: never
      /** 화면에 보이지 않고 화면 낭독기만 읽는 이름. label이 없을 때 넣는다 */
      'aria-label': string
    }

type InputProps = Omit<BaseInputProps, 'className' | 'aria-label'> &
  VariantProps<typeof inputVariants> &
  InputName & {
    icon?: ReactNode
    /** 이름과 입력창을 감싼 전체에 적용한다 */
    className?: string
  }

export const Input = ({
  label,
  variant,
  hasButton,
  icon,
  className,
  onKeyDown,
  ...props
}: InputProps) => {
  const handleKeyDown: BaseInputProps['onKeyDown'] = (event) => {
    // 한글을 조합하는 중의 Enter는 글자를 끝내는 키다. 넘기면 마지막 글자가 한 번 더 입력된다.
    if (event.key === 'Enter' && event.nativeEvent.isComposing) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onKeyDown?.(event)
  }

  return (
    <label className={cn('flex w-full flex-col gap-8', className)}>
      {label && <span className='text-body-sm-regular text-secondary'>{label}</span>}
      <span className={cn(inputVariants({ variant, hasButton }))}>
        {icon}
        <BaseInput
          {...props}
          onKeyDown={handleKeyDown}
          className='min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtitle'
        />
      </span>
    </label>
  )
}
