import { SearchIcon } from '@repo/ui/icons/search-icon'
import { Input } from '@repo/ui/input'
import { useEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'

import { useRemoveSearchKeywordMutation } from '@/features/book/search/hooks/mutations'
import { useSearchHistoryQuery } from '@/features/book/search/hooks/queries'
import { useDismiss } from '@/features/book/search/hooks/useDismiss'

import { SearchHistory } from './SearchHistory'

interface SearchBarProps {
  query: string
  onSearch: (query: string) => void
}

export const SearchBar = ({ query, onSearch }: SearchBarProps) => {
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const { keywords } = useSearchHistoryQuery()
  const { mutate: removeSearchKeyword } = useRemoveSearchKeywordMutation()

  useDismiss(formRef, isHistoryOpen, () => setIsHistoryOpen(false))

  // key로 새로 만들면 검색할 때마다 입력창의 포커스가 풀린다. 주소가 바뀌면 글자만 맞춘다.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = query
  }, [query])

  const search = (nextQuery: string) => {
    setIsHistoryOpen(false)
    onSearch(nextQuery)
  }

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault()
    const nextQuery = inputRef.current?.value.trim() ?? ''
    if (nextQuery !== '') search(nextQuery)
  }

  const handleKeyDown: ComponentProps<'input'>['onKeyDown'] = (event) => {
    // Enter를 누르고 있으면 화면이 바뀌기 전에 또 검색되어 방문 기록이 늘어난다. (SEARCH-01-6)
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  const handleSelect = (keyword: string) => {
    // 지금 검색어와 같은 기록을 누르면 주소가 그대로라, 입력하던 글자를 여기서 맞춘다.
    if (inputRef.current) inputRef.current.value = keyword
    search(keyword)
  }

  return (
    <form
      ref={formRef}
      role='search'
      onSubmit={handleSubmit}
      className='relative z-1 mt-16 md:max-w-480'
    >
      <Input
        ref={inputRef}
        aria-label='검색어'
        placeholder='검색어를 입력하세요'
        defaultValue={query}
        // 검색하고 나면 입력창에 머문 채 목록만 닫힌다. 다시 누르면 열리게 두 이벤트를 모두 듣는다.
        onFocus={() => setIsHistoryOpen(true)}
        onClick={() => setIsHistoryOpen(true)}
        onKeyDown={handleKeyDown}
        icon={<SearchIcon />}
        autoComplete='off'
        enterKeyHint='search'
      />
      {isHistoryOpen && keywords.length > 0 && (
        <SearchHistory
          keywords={keywords}
          onSelect={handleSelect}
          onRemove={removeSearchKeyword}
        />
      )}
    </form>
  )
}
