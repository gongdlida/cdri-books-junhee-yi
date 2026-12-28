import { Button } from '@repo/ui/button'
import { Input } from '@repo/ui/input'
import { Select } from '@repo/ui/select'
import { useState } from 'react'
import type { ComponentProps, RefObject } from 'react'

import { SEARCH_TARGETS } from '@/features/book/search/constant'
import type { SearchTarget } from '@/server/book/search/book-list/contract'

interface DetailSearchFormProps {
  inputRef: RefObject<HTMLInputElement | null>
  query: string
  target?: SearchTarget
  onSearch: (query: string, target: SearchTarget) => void
}

export const DetailSearchForm = ({
  inputRef,
  query,
  target = SEARCH_TARGETS[0].value,
  onSearch,
}: DetailSearchFormProps) => {
  const [chosenTarget, setChosenTarget] = useState<SearchTarget>()
  const currentTarget = chosenTarget ?? target

  const handleSubmit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault()
    const nextQuery = inputRef.current?.value.trim() ?? ''
    if (nextQuery !== '') onSearch(nextQuery, currentTarget)
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-16'>
      <div className='flex gap-4'>
        <Select
          aria-label='검색 조건'
          options={SEARCH_TARGETS}
          value={currentTarget}
          onChange={setChosenTarget}
          className='w-100 shrink-0'
        />
        <Input
          ref={inputRef}
          variant='underline'
          aria-label='상세 검색어'
          placeholder='검색어 입력'
          defaultValue={query}
          autoComplete='off'
          enterKeyHint='search'
          className='min-w-0'
        />
      </div>
      <Button type='submit' size='sm'>
        검색하기
      </Button>
    </form>
  )
}
