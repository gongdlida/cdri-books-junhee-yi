import { useEffect } from 'react'
import type { RefObject } from 'react'

/**
 * 열려 있는 동안 바깥을 누르거나, 포커스가 바깥으로 옮겨 가거나, Esc를 누르면 알린다.
 * 기록을 지우면 누른 버튼이 사라져 포커스가 문서로 옮겨 가므로, 키와 포커스를 문서에서 듣는다.
 */
export const useDismiss = (
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  onDismiss: () => void,
) => {
  useEffect(() => {
    if (!isOpen) return

    const handleOutside = ({ target }: Event) => {
      if (target instanceof Node && !containerRef.current?.contains(target)) onDismiss()
    }
    const handleKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') onDismiss()
    }

    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('focusin', handleOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('focusin', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [containerRef, isOpen, onDismiss])
}
