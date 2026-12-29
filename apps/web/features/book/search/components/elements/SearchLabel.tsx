import { RESULT_LABEL, SEARCH_TARGETS } from '@/features/book/search/constant'
import type { SearchTarget } from '@/server/book/search/book-list/contract'

interface SearchLabelProps {
  query: string
  /** 상세 검색이면 있다 */
  target?: SearchTarget
}

/** 건수 앞의 글자다. 상세 검색이면 조건과 검색어를 보여주고, 좁으면 검색어만 줄인다. (SEARCH-14) */
export const SearchLabel = ({ query, target }: SearchLabelProps) => {
  const targetLabel = SEARCH_TARGETS.find(({ value }) => value === target)?.label
  if (!targetLabel) return RESULT_LABEL

  return (
    <>
      <span className='shrink-0'>{`${targetLabel} '`}</span>
      {/* 세로까지 숨기는 truncate를 쓰면 g의 아래쪽이 잘린다. */}
      <span className='min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap'>
        {query}
      </span>
      <span className='shrink-0'>{"' 검색 결과"}</span>
    </>
  )
}
