'use client'

import { useAddSearchKeywordMutation } from '@/features/book/search/hooks/mutations'
import { useRefreshBookListQuery } from '@/features/book/search/hooks/queries'
import { useSearchAddress } from '@/features/book/search/hooks/useSearchAddress'

import { EmptyResult } from './EmptyResult'
import { ResultCount } from './ResultCount'
import { SearchBar } from './SearchBar'
import { SearchResult } from './SearchResult'

export const SearchContent = () => {
  const { condition, pageInAddress, moveTo, replaceWith } = useSearchAddress()
  const refreshBookList = useRefreshBookListQuery()
  const { mutate: addSearchKeyword } = useAddSearchKeywordMutation()
  const { query } = condition

  const handleSearch = (nextQuery: string) => {
    // 저장이 끝나기를 기다리지 않는다. 저장이 느리거나 실패해도 검색은 진행한다. (SEARCH-05)
    addSearchKeyword(nextQuery)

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
