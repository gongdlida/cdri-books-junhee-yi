import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../Button/Button'
import { showToast, ToastRegion } from './Toast'

const meta = {
  title: '토스트',
  component: ToastRegion,
} satisfies Meta<typeof ToastRegion>

export default meta

type Story = StoryObj<typeof meta>

export const Message: Story = {
  name: '문구만',
  render: () => (
    <>
      <Button size='sm' onClick={() => showToast({ message: '저장할 수 없어요' })}>
        띄우기
      </Button>
      <ToastRegion />
    </>
  ),
}

export const WithAction: Story = {
  name: '버튼이 있음',
  render: () => (
    <>
      <Button
        size='sm'
        onClick={() =>
          showToast({
            message: '저장하지 못했어요',
            action: { label: '다시 시도', onClick: () => {} },
          })
        }
      >
        띄우기
      </Button>
      <ToastRegion />
    </>
  ),
}
