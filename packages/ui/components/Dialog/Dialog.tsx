import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { useRef } from 'react'

import { cn } from '../../lib/cn'
import { Button } from '../Button/Button'

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 계속할지 묻는 문장 */
  message: string
  /** 왼쪽 버튼의 이름 */
  cancelLabel?: string
  /** 왼쪽 버튼을 누르면 할 일. 바깥 누르기와 Esc에는 불리지 않는다. 다이얼로그는 스스로 닫힌다 */
  onCancel?: () => void
  /** 계속하는 버튼의 이름 */
  confirmLabel: string
  /** 계속하는 버튼을 누르면 할 일. 다이얼로그는 스스로 닫힌다 */
  onConfirm: () => void
  /** 다이얼로그에 적용한다 */
  className?: string
}

/** 두 버튼, 바깥 누르기, Esc로 닫힌다. 닫히면 열기 전에 선택한 자리로 돌아간다. */
export const Dialog = ({
  open,
  onOpenChange,
  message,
  cancelLabel = '취소',
  onCancel,
  confirmLabel,
  onConfirm,
  className,
}: DialogProps) => {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <BaseDialog.Root open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className='fixed inset-0 bg-overlay/45' />
        <BaseDialog.Popup
          // 정하지 않으면 터치로 열었을 때 버튼이 아니라 다이얼로그가 선택된다.
          initialFocus={cancelRef}
          className={cn(
            'fixed inset-x-16 inset-y-0 m-auto h-fit max-w-320 rounded-lg bg-page p-24 shadow-popup',
            className,
          )}
        >
          <BaseDialog.Title className='py-10 text-center text-title-sm-bold leading-24'>
            {message}
          </BaseDialog.Title>
          <div className='mt-24 flex gap-8'>
            <BaseDialog.Close
              ref={cancelRef}
              render={<Button variant='secondary' />}
              onClick={onCancel}
              className='flex-1'
            >
              {cancelLabel}
            </BaseDialog.Close>
            <BaseDialog.Close render={<Button />} onClick={onConfirm} className='flex-1'>
              {confirmLabel}
            </BaseDialog.Close>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
