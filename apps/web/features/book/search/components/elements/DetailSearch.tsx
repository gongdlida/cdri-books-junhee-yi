import { Button } from '@repo/ui/button'
import { Popover } from '@repo/ui/popover'
import { useRef, useState } from 'react'

import { DetailSearchForm } from '@/features/book/search/components/elements/DetailSearchForm'
import type { SearchTarget } from '@/server/book/search/book-list/contract'

interface DetailSearchProps {
  /** 지금 결과에 적용된 상세 검색어. 전체 검색이면 비어 있다 */
  query: string
  target?: SearchTarget
  onSearch: (query: string, target: SearchTarget) => void
}

export const DetailSearch = ({ query, target, onSearch }: DetailSearchProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  const handleSearch = (nextQuery: string, nextTarget: SearchTarget) => {
    setIsOpen(false)
    onSearch(nextQuery, nextTarget)
  }

  return (
    <Popover
      aria-label='상세 검색'
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant='outline' size='sm'>
          상세검색
        </Button>
      }
      initialFocus={inputRef}
      align='end'
      sideOffset={15}
      collisionPadding={16}
      className='w-(--available-width) px-24 py-36 md:w-360'
    >
      {/* 닫으면 사라지므로 고치던 값도 버려진다. (SEARCH-12) */}
      <DetailSearchForm
        inputRef={inputRef}
        query={query}
        target={target}
        onSearch={handleSearch}
      />
    </Popover>
  )
}
