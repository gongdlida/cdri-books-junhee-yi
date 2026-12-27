'use client'

import { useRefreshBookListQuery } from '@/features/book/search/hooks/queries'
import { useSearchAddress } from '@/features/book/search/hooks/useSearchAddress'

import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchBar } from './SearchBar'
import { SearchResult } from './SearchResult'

export const SearchContent = () => {
  const { condition, readCondition, moveTo, replaceWith } = useSearchAddress()
  const refreshBookList = useRefreshBookListQuery()
  const { query } = condition

  const handleSearch = (nextQuery: string) => {
    const nextCondition = { query: nextQuery, page: 1 }
    // Enter를 연달아 누르면 화면이 다시 그려지기 전에 또 불려서, 화면의 query와 비교하지 않는다.
    if (nextQuery !== readCondition().query) {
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
          <ResultCount isSearching={false} totalCount={0} />
          <EmptyResult />
        </>
      ) : (
        <SearchResult condition={condition} />
      )}
    </>
  )
}
