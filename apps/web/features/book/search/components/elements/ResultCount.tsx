interface ResultCountProps {
  /** 결과를 기다리는 동안에는 넣지 않는다 */
  totalCount?: number
}

export const ResultCount = ({ totalCount }: ResultCountProps) => {
  return (
    <div className='mt-24 flex gap-16 text-body-md-regular'>
      <p>도서 검색 결과</p>
      <p role='status'>
        {totalCount === undefined ? (
          '검색 중…'
        ) : (
          <>
            총 <span className='text-accent'>{totalCount.toLocaleString('ko-KR')}</span>건
          </>
        )}
      </p>
    </div>
  )
}
