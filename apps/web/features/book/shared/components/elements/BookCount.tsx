import type { ReactNode } from 'react'

import { formatNumber } from '@/features/common/transform'

interface BookCountProps {
  /** 건수 앞의 글자. 자리가 모자라면 이 글자만 줄어든다 */
  label: ReactNode
  /** 불러오는 동안 건수 대신 보여줄 글자 */
  loadingText?: string
  /** 화면에서 숨긴다. 화면 낭독기가 읽을 자리는 남는다 */
  isHidden: boolean
  /** 불러오는 중이거나 실패하면 없다 */
  totalCount?: number
}

export const BookCount = ({
  label,
  loadingText,
  isHidden,
  totalCount,
}: BookCountProps) => {
  return (
    <div className={isHidden ? 'sr-only' : 'mt-24 flex gap-16 text-body-md-regular'}>
      {!isHidden && <p className='flex min-w-0'>{label}</p>}
      {/* 글자와 함께 새로 생기면 화면 낭독기가 읽지 않을 수 있어, 알릴 것이 없어도 남겨 둔다. */}
      <p role='status' className='shrink-0'>
        {loadingText}
        {totalCount !== undefined && (
          <>
            총 <span className='text-accent'>{formatNumber(totalCount)}</span>건
          </>
        )}
      </p>
    </div>
  )
}
