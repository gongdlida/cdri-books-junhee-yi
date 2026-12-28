import { formatNumber } from '@/features/common/transform'

interface BookCountProps {
  label: string
  /** 불러오는 동안 건수 대신 보여줄 글자 */
  loadingText?: string
  isFailed: boolean
  /** 불러오는 중이거나 실패하면 없다 */
  totalCount?: number
}

export const BookCount = ({
  label,
  loadingText,
  isFailed,
  totalCount,
}: BookCountProps) => {
  return (
    <div className={isFailed ? 'sr-only' : 'mt-24 flex gap-16 text-body-md-regular'}>
      {!isFailed && <p>{label}</p>}
      {/* 글자와 함께 새로 생기면 화면 낭독기가 읽지 않을 수 있어, 알릴 것이 없어도 남겨 둔다. */}
      <p role='status'>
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
