import { formatNumber } from '@/features/common/transform'

interface ResultCountProps {
  isLoading: boolean
  isFailed: boolean
  /** 불러오는 중이거나 실패하면 없다 */
  totalCount?: number
}

export const ResultCount = ({ isLoading, isFailed, totalCount }: ResultCountProps) => {
  // TODO: 불러오는 동안의 `검색 중…`과 흐린 목록은 UI/UX 개선에서 스켈레톤으로 바꾼다.
  return (
    <div className={isFailed ? 'sr-only' : 'mt-24 flex gap-16 text-body-md-regular'}>
      {!isFailed && <p>도서 검색 결과</p>}
      {/* 글자와 함께 새로 생기면 화면 낭독기가 읽지 않을 수 있어, 알릴 것이 없어도 남겨 둔다. */}
      <p role='status'>
        {isLoading && '검색 중…'}
        {totalCount !== undefined && (
          <>
            총 <span className='text-accent'>{formatNumber(totalCount)}</span>건
          </>
        )}
      </p>
    </div>
  )
}
