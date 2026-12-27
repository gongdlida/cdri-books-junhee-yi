import { formatNumber } from '@/features/common/transform'

interface ResultCountProps {
  isSearching: boolean
  /** 검색에 실패하면 받은 건수가 없다 */
  totalCount?: number
}

export const ResultCount = ({ isSearching, totalCount }: ResultCountProps) => {
  // TODO: 불러오는 동안의 `검색 중…`과 흐린 목록은 UI/UX 개선에서 스켈레톤으로 바꾼다.
  return (
    <div className='mt-24 flex gap-16 text-body-md-regular'>
      <p>도서 검색 결과</p>
      <p role='status'>
        {isSearching && '검색 중…'}
        {!isSearching && totalCount !== undefined && (
          <>
            총 <span className='text-accent'>{formatNumber(totalCount)}</span>건
          </>
        )}
      </p>
    </div>
  )
}
