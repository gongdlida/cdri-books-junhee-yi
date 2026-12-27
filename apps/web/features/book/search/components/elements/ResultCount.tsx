import { formatNumber } from '@/features/common/transform'

interface ResultCountProps {
  /** 현재 검색어의 총 건수. 아직 모르면 없다 */
  totalCount?: number
}

export const ResultCount = ({ totalCount }: ResultCountProps) => {
  // TODO: 불러오는 동안의 `검색 중…`과 흐린 목록은 UI/UX 개선에서 스켈레톤으로 바꾼다.
  return (
    <div className='mt-24 flex gap-16 text-body-md-regular'>
      <p>도서 검색 결과</p>
      <p role='status'>
        {totalCount === undefined ? (
          '검색 중…'
        ) : (
          <>
            총 <span className='text-accent'>{formatNumber(totalCount)}</span>건
          </>
        )}
      </p>
    </div>
  )
}
