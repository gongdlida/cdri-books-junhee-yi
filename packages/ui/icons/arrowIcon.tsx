import type { ComponentProps } from 'react'

/** 아래를 가리키는 화살표. 뜻은 옆의 글자가 전하므로 화면 낭독기는 읽지 않는다. */
export const ArrowIcon = (props: ComponentProps<'svg'>) => {
  return (
    <svg width={14} height={8} viewBox='0 0 14 8' fill='none' aria-hidden {...props}>
      <path
        d='M2 -5.24537e-07L7 5L12 -8.74228e-08L14 1L7 8L-4.37114e-08 0.999999L2 -5.24537e-07Z'
        fill='#B1B8C0'
      />
    </svg>
  )
}
