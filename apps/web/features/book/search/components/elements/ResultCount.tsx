import { formatNumber } from '@/features/common/transform'

interface ResultCountProps {
  isSearching: boolean
  /** 현재 검색어의 총 건수. 아직 모르면 없다 */
  totalCount?: number
}

export const ResultCount = ({ isSearching, totalCount }: ResultCountProps) => {
  const isCountKnown = totalCount !== undefined
  const isBlank = !isCountKnown && !isSearching

  // TODO: 불러오는 동안의 `검색 중…`과 흐린 목록은 UI/UX 개선에서 스켈레톤으로 바꾼다.
  return (
    <div className={isBlank ? 'sr-only' : 'mt-24 flex gap-16 text-body-md-regular'}>
      {!isBlank && <p>도서 검색 결과</p>}
      {/* 글자와 함께 새로 생기면 화면 낭독기가 읽지 않을 수 있어, 알릴 것이 없어도 남겨 둔다. */}
      <p role='status'>
        {isCountKnown && (
          <>
            총 <span className='text-accent'>{formatNumber(totalCount)}</span>건
          </>
        )}
        {!isCountKnown && isSearching && '검색 중…'}
      </p>
    </div>
  )
}
