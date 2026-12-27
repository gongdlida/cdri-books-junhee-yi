import type { ReactNode } from 'react'

interface NoticeProps {
  message: string
  /** 안내를 본 사용자가 할 수 있는 일 */
  action?: ReactNode
}

export const Notice = ({ message, action }: NoticeProps) => {
  return (
    <div role='alert' className='flex flex-col items-center gap-24 py-80 text-center'>
      <p className='text-body-md-regular leading-24 break-keep text-secondary'>
        {message}
      </p>
      {action}
    </div>
  )
}
