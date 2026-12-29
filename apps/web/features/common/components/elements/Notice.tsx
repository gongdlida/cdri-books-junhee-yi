import type { ReactNode } from 'react'

interface NoticeProps {
  message: string
  /** 안내를 본 사용자가 할 수 있는 일 */
  action: ReactNode
}

export const Notice = ({ message, action }: NoticeProps) => {
  // 본문의 아래 여백(`pb-80`)까지 채워야 위아래 여백이 같다. 화면이 낮으면 36px씩 남긴다. (APP-09)
  return (
    <div
      role='alert'
      className='-mb-80 flex flex-1 flex-col items-center justify-center gap-24 py-36 text-center'
    >
      <p className='text-body-md-regular leading-24 break-keep text-secondary'>
        {message}
      </p>
      {action}
    </div>
  )
}
