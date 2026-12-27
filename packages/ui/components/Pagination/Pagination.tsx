import { Button as BaseButton } from '@base-ui/react/button'

import { cn } from '../../lib/cn'
import { listPageNumbers } from './list-page-numbers'
import { pageButtonVariants } from './pagination.variants'

interface PaginationProps {
  page: number
  lastPage: number
  onPageChange: (page: number) => void
  className?: string
}

export const Pagination = ({
  page,
  lastPage,
  onPageChange,
  className,
}: PaginationProps) => {
  return (
    <nav aria-label='페이지' className={cn('flex justify-center', className)}>
      {/* 끝에 닿아 누를 수 없게 되어도 키보드로 선택한 자리를 잃지 않게 한다. */}
      <BaseButton
        focusableWhenDisabled
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={pageButtonVariants()}
      >
        이전
      </BaseButton>
      {listPageNumbers(page, lastPage).map((number) => (
        <BaseButton
          key={number}
          aria-label={`${number}페이지`}
          aria-current={number === page ? 'page' : undefined}
          onClick={() => onPageChange(number)}
          className={pageButtonVariants({ current: number === page })}
        >
          {number}
        </BaseButton>
      ))}
      <BaseButton
        focusableWhenDisabled
        disabled={page >= lastPage}
        onClick={() => onPageChange(page + 1)}
        className={pageButtonVariants()}
      >
        다음
      </BaseButton>
    </nav>
  )
}
