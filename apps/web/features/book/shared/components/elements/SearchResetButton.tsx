import { Button } from '@repo/ui/button'
import { CloseIcon } from '@repo/ui/icons/closeIcon'

interface SearchResetButtonProps {
  onReset: () => void
}

/** 검색창 안의 오른쪽 끝에 겹쳐 놓는다. 검색창을 감싼 요소가 자리의 기준(relative)이다. */
export const SearchResetButton = ({ onReset }: SearchResetButtonProps) => {
  return (
    <Button
      variant='text'
      size='xs'
      aria-label='초기화'
      onClick={onReset}
      // 버튼을 키우면 선택 테두리가 검색창 밖으로 나간다. 누르는 영역만 after로 넓힌다.
      className='absolute top-1/2 right-25 -translate-y-1/2 after:absolute after:-inset-13'
    >
      <CloseIcon />
    </Button>
  )
}
