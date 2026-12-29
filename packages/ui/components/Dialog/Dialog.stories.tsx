import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '../Button/Button'
import { Dialog } from './Dialog'

const meta = {
  title: '다이얼로그',
  component: Dialog,
  args: {
    open: false,
    onOpenChange: () => {},
    message: '검색을 초기화할까요?',
    confirmLabel: '초기화',
    onConfirm: () => {},
  },
  render: function DialogStory(args) {
    const [isOpen, setIsOpen] = useState(args.open)
    return (
      <>
        <Button size='sm' onClick={() => setIsOpen(true)}>
          열기
        </Button>
        <Dialog {...args} open={isOpen} onOpenChange={setIsOpen} />
      </>
    )
  },
} satisfies Meta<typeof Dialog>

export default meta

type Story = StoryObj<typeof meta>

export const Closed: Story = { name: '닫힘' }

export const Open: Story = { name: '열림', args: { open: true } }

export const CancelLabel: Story = {
  name: '왼쪽 버튼의 이름',
  args: { open: true, cancelLabel: '유지' },
}
