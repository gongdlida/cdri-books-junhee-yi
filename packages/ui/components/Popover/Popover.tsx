import { Popover as BasePopover } from '@base-ui/react/popover'
import type { ComponentProps, ReactElement, ReactNode, RefObject } from 'react'

import { CloseSmallIcon } from '../../icons/closeSmallIcon'
import { cn } from '../../lib/cn'
import { Button } from '../Button/Button'

interface PopoverProps extends Pick<
  ComponentProps<typeof BasePopover.Positioner>,
  'align' | 'sideOffset' | 'collisionPadding'
> {
  /** 화면에 보이지 않고 화면 낭독기만 읽는 팝업의 이름 */
  'aria-label': string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 누르면 팝업을 여는 버튼. 팝업은 이 버튼의 아래에 놓인다 */
  trigger: ReactElement
  /** 열었을 때 선택할 요소 */
  initialFocus?: RefObject<HTMLElement | null>
  /** 팝업에 적용한다 */
  className?: string
  children: ReactNode
}

/** 닫기 버튼, 바깥 누르기, Esc로 닫힌다. */
export const Popover = ({
  'aria-label': label,
  open,
  onOpenChange,
  trigger,
  initialFocus,
  align,
  sideOffset,
  collisionPadding,
  className,
  children,
}: PopoverProps) => {
  return (
    <BasePopover.Root open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          align={align}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          // 화면이 낮아도 버튼 위로 올라가지 않는다. 넘친 부분은 스크롤해서 본다.
          collisionAvoidance={{ side: 'none', align: 'shift' }}
        >
          <BasePopover.Popup
            aria-label={label}
            initialFocus={initialFocus}
            className={cn('relative rounded-lg bg-page shadow-popup', className)}
          >
            {/* 그림은 20px이고 누르는 영역은 24px이라, 그림이 끝에서 8px 떨어진다. */}
            <BasePopover.Close
              aria-label='닫기'
              render={<Button variant='text' size='xs' />}
              className='absolute top-6 right-6'
            >
              <CloseSmallIcon />
            </BasePopover.Close>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  )
}
