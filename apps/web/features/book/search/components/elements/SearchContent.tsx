'use client'

import { useRefreshBookListQuery } from '@/features/book/search/hooks/queries'
import { useSearchAddress } from '@/features/book/search/hooks/useSearchAddress'

import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchBar } from './SearchBar'
import { SearchResult } from './SearchResult'

export const SearchContent = () => {
  const { condition, pageInAddress, moveTo, replaceWith } = useSearchAddress()
  const refreshBookList = useRefreshBookListQuery()
  const { query } = condition

  const handleSearch = (nextQuery: string) => {
    const nextCondition = { query: nextQuery, page: 1 }
    if (nextQuery !== query) {
      moveTo(nextCondition)
      return
    }
    replaceWith(nextCondition)
    refreshBookList(nextCondition)
  }

  return (
    <>
      <SearchBar query={query} onSearch={handleSearch} />
      {query === '' ? (
        <>
          <ResultCount isLoading={false} isFailed={false} totalCount={0} />
          <EmptyResult />
        </>
      ) : (
        <SearchResult
          condition={condition}
          pageInAddress={pageInAddress}
          onPageChange={(page) => moveTo({ query, page })}
          onPageCorrect={(page) => replaceWith({ query, page })}
        />
      )}
    </>
  )
}
