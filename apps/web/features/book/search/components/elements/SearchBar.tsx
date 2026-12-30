import { SearchIcon } from '@repo/ui/icons/searchIcon'
import { Input } from '@repo/ui/input'
import { useEffect, useRef, useState } from 'react'
import type { ComponentProps, RefObject } from 'react'

import { SearchHistory } from '@/features/book/search/components/elements/SearchHistory'
import { useRemoveSearchKeywordMutation } from '@/features/book/search/hooks/mutations'
import { useSearchHistoryQuery } from '@/features/book/search/hooks/queries'
import { useDismiss } from '@/features/book/search/hooks/useDismiss'
import { SearchResetButton } from '@/features/book/shared/components/elements/SearchResetButton'
import type { SearchTarget } from '@/server/book/search/book-list/contract'

interface SearchBarProps {
  inputRef: RefObject<HTMLInputElement | null>
  /** 지금 결과의 검색어. 검색 전에는 비어 있다 */
  query: string
  /** 상세 검색이면 있다 */
  target?: SearchTarget
  /** 빈 검색어도 알린다 */
  onSearch: (query: string) => void
}

export const SearchBar = ({ inputRef, query, target, onSearch }: SearchBarProps) => {
  const formRef = useRef<HTMLFormElement>(null)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const { keywords } = useSearchHistoryQuery()
  const { mutate: removeSearchKeyword } = useRemoveSearchKeywordMutation()

  // 상세 검색 결과에서는 검색창이 비어 있다. (SEARCH-15)
  const canReset = query !== '' && !target

  useDismiss(formRef, isHistoryOpen, () => setIsHistoryOpen(false))

  // key로 새로 만들면 검색할 때마다 입력창의 포커스가 풀린다. 주소가 바뀌면 글자만 맞춘다.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = target ? '' : query
  }, [inputRef, query, target])

  const search = (nextQuery: string) => {
    setIsHistoryOpen(false)
    onSearch(nextQuery)
  }

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault()
    const nextQuery = inputRef.current?.value.trim() ?? ''
    // 검색 전 화면에서는 열린 기록까지 그대로 둔다. (SEARCH-02)
    if (nextQuery === '' && query === '') return
    search(nextQuery)
  }

  const handleReset = () => {
    search('')
    // 누른 버튼이 사라지면 키보드로 선택한 자리를 잃는다. (SEARCH-19)
    inputRef.current?.focus()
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
      className='relative z-1 min-w-0 flex-1'
    >
      <Input
        ref={inputRef}
        aria-label='검색어'
        placeholder='검색어를 입력하세요'
        defaultValue={target ? '' : query}
        // 검색하고 나면 입력창에 머문 채 목록만 닫힌다. 다시 누르면 열리게 두 이벤트를 모두 듣는다.
        onFocus={() => setIsHistoryOpen(true)}
        onClick={() => setIsHistoryOpen(true)}
        hasButton={canReset}
        icon={<SearchIcon />}
        autoComplete='off'
        enterKeyHint='search'
      />
      {canReset && <SearchResetButton onReset={handleReset} />}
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
