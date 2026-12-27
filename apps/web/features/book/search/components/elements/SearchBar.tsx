import { SearchIcon } from '@repo/ui/icons/search-icon'
import { Input } from '@repo/ui/input'
import { useEffect, useRef } from 'react'
import type { ComponentProps } from 'react'

interface SearchBarProps {
  query: string
  onSearch: (query: string) => void
}

export const SearchBar = ({ query, onSearch }: SearchBarProps) => {
  const inputRef = useRef<HTMLInputElement>(null)

  // key로 새로 만들면 검색할 때마다 입력창의 포커스가 풀린다. 주소가 바뀌면 글자만 맞춘다.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = query
  }, [query])

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault()
    const nextQuery = inputRef.current?.value.trim() ?? ''
    if (nextQuery !== '') onSearch(nextQuery)
  }

  const handleKeyDown: ComponentProps<'input'>['onKeyDown'] = (event) => {
    // Enter를 누르고 있으면 화면이 바뀌기 전에 또 검색되어 방문 기록이 늘어난다. (SEARCH-01-6)
    if (event.key === 'Enter' && event.repeat) event.preventDefault()
  }

  return (
    <form role='search' onSubmit={handleSubmit} className='mt-16 md:max-w-480'>
      <Input
        ref={inputRef}
        aria-label='검색어'
        placeholder='검색어를 입력하세요'
        defaultValue={query}
        onKeyDown={handleKeyDown}
        icon={<SearchIcon />}
        autoComplete='off'
        enterKeyHint='search'
      />
    </form>
  )
}
