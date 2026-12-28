import type { ComponentProps } from 'react'

/** 20px 닫기. 뜻은 버튼의 이름이 전하므로 화면 낭독기는 읽지 않는다. */
export const CloseSmallIcon = (props: ComponentProps<'svg'>) => {
  return (
    <svg width={20} height={20} viewBox='0 0 20 20' fill='none' aria-hidden {...props}>
      <path
        d='M14.6582 4.16669L9.99984 8.82502L5.3415 4.16669L4.1665 5.34169L8.82484 10L4.1665 14.6584L5.3415 15.8334L9.99984 11.175L14.6582 15.8334L15.8332 14.6584L11.1748 10L15.8332 5.34169L14.6582 4.16669Z'
        fill='#B1B8C0'
      />
    </svg>
  )
}
