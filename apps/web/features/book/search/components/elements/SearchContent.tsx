'use client'

import { useRef } from 'react'
import type { ComponentProps } from 'react'

import { DetailSearch } from '@/features/book/search/components/elements/DetailSearch'
import { SearchBar } from '@/features/book/search/components/elements/SearchBar'
import { SearchResult } from '@/features/book/search/components/elements/SearchResult'
import { EMPTY_MESSAGE, RESULT_LABEL } from '@/features/book/search/constant'
import { useAddSearchKeywordMutation } from '@/features/book/search/hooks/mutations'
import { useRefreshBookListQuery } from '@/features/book/search/hooks/queries'
import { useSearchAddress } from '@/features/book/search/hooks/useSearchAddress'
import { isSameSearch } from '@/features/book/search/transform'
import { BookCount } from '@/features/book/shared/components/elements/BookCount'
import { EmptyBooks } from '@/features/book/shared/components/elements/EmptyBooks'
import type {
  BookListRequest,
  SearchTarget,
} from '@/server/book/search/book-list/contract'

export const SearchContent = () => {
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { condition, pageInAddress, moveTo, replaceWith, reset } = useSearchAddress()
  const refreshBookList = useRefreshBookListQuery()
  const { mutate: addSearchKeyword } = useAddSearchKeywordMutation()
  const { query, target } = condition

  const search = (nextCondition: BookListRequest) => {
    if (!isSameSearch(condition, nextCondition)) {
      moveTo(nextCondition)
      return
    }
    replaceWith(nextCondition)
    refreshBookList(nextCondition)
  }

  const handleSearch = (nextQuery: string) => {
    if (nextQuery === '') {
      reset()
      return
    }
    // 저장이 끝나기를 기다리지 않는다. 저장이 느리거나 실패해도 검색은 진행한다. (SEARCH-05)
    addSearchKeyword(nextQuery)
    search({ query: nextQuery, page: 1 })
  }

  const handleDetailSearch = (nextQuery: string, nextTarget: SearchTarget) => {
    // 입력만 하고 검색하지 않은 글자는 주소에 없어 여기서 비운다. (SEARCH-15)
    if (searchInputRef.current) searchInputRef.current.value = ''
    search({ query: nextQuery, target: nextTarget, page: 1 })
  }

  const handleKeyDown: ComponentProps<'div'>['onKeyDown'] = (event) => {
    // Enter를 누르고 있으면 또 검색되어 방문 기록이 늘거나(SEARCH-01-6), 검색하고 닫힌 팝업이 다시 열린다.
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  return (
    <>
      <div
        role='none'
        onKeyDown={handleKeyDown}
        className='mt-16 flex items-center gap-16'
      >
        <SearchBar
          inputRef={searchInputRef}
          query={query}
          target={target}
          onSearch={handleSearch}
        />
        <DetailSearch
          query={target ? query : ''}
          target={target}
          onSearch={handleDetailSearch}
        />
      </div>
      {query === '' ? (
        <>
          <BookCount label={RESULT_LABEL} isHidden={false} totalCount={0} />
          <EmptyBooks message={EMPTY_MESSAGE} />
        </>
      ) : (
        <SearchResult
          condition={condition}
          pageInAddress={pageInAddress}
          onPageChange={(page) => moveTo({ ...condition, page })}
          onPageCorrect={(page) => replaceWith({ ...condition, page })}
        />
      )}
    </>
  )
}
