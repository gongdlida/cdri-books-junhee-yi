'use client'

import { useSearchAddress } from '../../hooks/useSearchAddress'
import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchBar } from './SearchBar'
import { SearchResult } from './SearchResult'

export const SearchContent = () => {
  const { condition, pageInAddress, moveTo, correctTo } = useSearchAddress()
  const { query } = condition

  return (
    <>
      <SearchBar
        query={query}
        onSearch={(nextQuery) => moveTo({ query: nextQuery, page: 1 })}
      />
      {query === '' ? (
        <>
          <ResultCount totalCount={0} />
          <EmptyResult />
        </>
      ) : (
        <SearchResult
          condition={condition}
          pageInAddress={pageInAddress}
          onPageChange={(page) => moveTo({ query, page })}
          onPageCorrect={(page) => correctTo({ query, page })}
        />
      )}
    </>
  )
}
