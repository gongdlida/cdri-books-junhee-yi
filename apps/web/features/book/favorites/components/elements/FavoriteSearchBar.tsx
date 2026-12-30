import { Button } from '@repo/ui/button'
import { CloseIcon } from '@repo/ui/icons/closeIcon'
import { SearchIcon } from '@repo/ui/icons/searchIcon'
import { Input } from '@repo/ui/input'
import { useEffect, useRef } from 'react'
import type { ComponentProps } from 'react'

interface FavoriteSearchBarProps {
  /** 지금 보여주는 책을 찾은 검색어. 찜한 책 전체를 보여주면 비어 있다 */
  query: string
  /** 앞뒤 공백을 없앤 검색어를 알린다. 빈 검색어도 알린다 */
  onSearch: (query: string) => void
}

export const FavoriteSearchBar = ({ query, onSearch }: FavoriteSearchBarProps) => {
  const inputRef = useRef<HTMLInputElement>(null)

  // key로 새로 만들면 검색할 때마다 입력창의 포커스가 풀린다. 주소가 바뀌면 글자만 맞춘다.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = query
  }, [query])

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault()
    onSearch(inputRef.current?.value.trim() ?? '')
  }

  const handleReset = () => {
    onSearch('')
    // 누른 버튼이 사라지면 키보드로 선택한 자리를 잃는다. (FAV-09)
    inputRef.current?.focus()
  }

  return (
    <form role='search' onSubmit={handleSubmit} className='relative mt-16'>
      <Input
        ref={inputRef}
        aria-label='찜한 책 검색어'
        placeholder='제목, 저자, 출판사로 검색하세요'
        defaultValue={query}
        hasButton={query !== ''}
        icon={<SearchIcon />}
        autoComplete='off'
        enterKeyHint='search'
      />
      {query !== '' && (
        <Button
          variant='text'
          size='xs'
          aria-label='초기화'
          onClick={handleReset}
          // 버튼을 키우면 선택 테두리가 검색창 밖으로 나간다. 누르는 영역만 after로 넓힌다.
          className='absolute top-1/2 right-25 -translate-y-1/2 after:absolute after:-inset-13'
        >
          <CloseIcon />
        </Button>
      )}
    </form>
  )
}
