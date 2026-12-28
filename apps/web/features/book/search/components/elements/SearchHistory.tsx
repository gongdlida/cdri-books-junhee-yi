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
    <div className='absolute inset-x-0 top-0 -z-1 rounded-3xl bg-secondary pt-control-lg'>
      <ul aria-label='검색 기록' className='flex flex-col gap-16 pt-15 pr-25 pb-24 pl-51'>
        {keywords.map((keyword) => (
          <li key={keyword} className='flex gap-16'>
            <Button
              variant='text'
              size='xs'
              onClick={() => onSelect(keyword)}
              className='min-w-0 flex-1 justify-start'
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
            >
              <CloseIcon />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
