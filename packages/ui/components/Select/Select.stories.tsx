import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Select } from './Select'

const meta = {
  title: '선택 목록',
  component: Select,
  args: {
    'aria-label': '정렬',
    options: [
      { value: 'latest', label: '최신순' },
      { value: 'title', label: '제목순' },
      { value: 'price', label: '가격순' },
    ],
    value: 'latest',
    onChange: () => {},
    className: 'w-100',
  },
  render: function SelectStory(args) {
    const [value, setValue] = useState(args.value)
    return <Select {...args} value={value} onChange={setValue} />
  },
} satisfies Meta<typeof Select>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = { name: '기본' }
