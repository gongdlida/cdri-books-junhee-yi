import { Button } from '@repo/ui/button'
import { CloseIcon } from '@repo/ui/icons/closeIcon'

interface SearchHistoryProps {
  keywords: string[]
  onSelect: (keyword: string) => void
  onRemove: (keyword: string) => void
}

/** 검색창 뒤에서 시작해 검색창의 배경이 아래로 이어진 것처럼 보인다. 아래의 내용을 밀어내지 않는다. */
export const SearchHistory = ({ keywords, onSelect, onRemove }: SearchHistoryProps) => {
  return (
    <div className='absolute inset-x-0 top-0 -z-1 overflow-hidden rounded-3xl bg-secondary pt-control-lg'>
      <ul
        aria-label='검색 기록'
        className='max-h-227 scroll-py-8 overflow-y-auto pt-7 pb-16'
      >
        {keywords.map((keyword) => (
          // 버튼을 줄 끝까지 키우면 선택 테두리가 잘린다. 누르는 영역만 after로 넓힌다.
          <li
            key={keyword}
            className='relative flex gap-16 py-8 pr-25 pl-51 hover:bg-hover/50'
          >
            <Button
              variant='text'
              size='xs'
              onClick={() => onSelect(keyword)}
              className='min-w-0 flex-1 justify-start after:absolute after:inset-y-0 after:right-57 after:left-0 not-data-disabled:hover:opacity-100'
            >
              {/* 세로까지 숨기는 truncate를 쓰면 g의 아래쪽이 잘린다. */}
              <span className='min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap'>
                {keyword}
              </span>
            </Button>
            <Button
              variant='text'
              size='xs'
              aria-label={`${keyword} 삭제`}
              onClick={() => onRemove(keyword)}
              className='after:absolute after:inset-y-0 after:right-0 after:w-57 not-data-disabled:hover:opacity-100'
            >
              <CloseIcon />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
