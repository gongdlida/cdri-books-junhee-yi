import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Button } from '../Button/Button'
import { Popover } from './Popover'

const meta = {
  title: '팝업',
  component: Popover,
  args: {
    'aria-label': '안내',
    open: false,
    onOpenChange: () => {},
    trigger: <Button size='sm'>열기</Button>,
    sideOffset: 15,
    className: 'px-24 py-36',
    children: '팝업의 내용',
  },
  render: function PopoverStory(args) {
    const [isOpen, setIsOpen] = useState(args.open)
    return <Popover {...args} open={isOpen} onOpenChange={setIsOpen} />
  },
} satisfies Meta<typeof Popover>

export default meta

type Story = StoryObj<typeof meta>

export const Closed: Story = { name: '닫힘' }

export const Open: Story = { name: '열림', args: { open: true } }
