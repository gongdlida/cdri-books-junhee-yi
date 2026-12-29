'use client'

import { Toast } from '@base-ui/react/toast'

import { cn } from '../../lib/cn'
import { Button } from '../Button/Button'

/** 늘 같은 id를 써서, 토스트가 있으면 하나 더 띄우지 않고 내용을 바꾼다. */
const TOAST_ID = 'toast'

// 화면이 토스트를 구독하지 않고 띄울 수 있게 컴포넌트 밖에 둔다. 구독하면 토스트가 바뀔 때마다 그 화면을 다시 그린다.
const toastManager = Toast.createToastManager()

interface ToastOptions {
  message: string
  /** 문구 오른쪽에 두는 버튼. 누르면 토스트가 사라진다 */
  action?: { label: string; onClick: () => void }
}

export const showToast = ({ message, action }: ToastOptions) => {
  toastManager.add({
    id: TOAST_ID,
    title: message,
    actionProps: action && {
      children: action.label,
      onClick: () => {
        toastManager.close(TOAST_ID)
        action.onClick()
      },
    },
  })
}

const ToastList = () => {
  const { toasts } = Toast.useToastManager()

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      // 기능정의서에 없는 동작이라 기본값인 밀어서 닫기를 끈다.
      swipeDirection={[]}
      className='flex items-center gap-16 rounded-lg bg-toast px-20 py-16 text-inverse'
    >
      <Toast.Title
        render={<p />}
        className='text-body-md-regular leading-24 wrap-anywhere break-keep'
      />
      <Toast.Action
        render={<Button variant='text' size='xs' />}
        className='shrink-0 text-inverse underline'
      />
    </Toast.Root>
  ))
}

interface ToastRegionProps {
  className?: string
}

/** 토스트가 뜨는 자리. 앱에 한 번만 둔다. */
export const ToastRegion = ({ className }: ToastRegionProps) => {
  return (
    <Toast.Provider toastManager={toastManager}>
      <Toast.Viewport
        aria-label='알림'
        className={cn('fixed inset-x-16 bottom-24 mx-auto w-fit max-w-480', className)}
      >
        <ToastList />
      </Toast.Viewport>
    </Toast.Provider>
  )
}
