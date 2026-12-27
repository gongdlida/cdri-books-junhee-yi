import type { Meta, StoryObj } from '@storybook/react-vite'

import { Pagination } from './Pagination'

const meta = {
  title: '페이지 번호',
  component: Pagination,
  args: { page: 5, lastPage: 20, onPageChange: () => {} },
} satisfies Meta<typeof Pagination>

export default meta

type Story = StoryObj<typeof meta>

export const Middle: Story = { name: '가운데' }

export const First: Story = { name: '첫 페이지', args: { page: 1 } }

export const Last: Story = { name: '마지막 페이지', args: { page: 20 } }

export const Few: Story = { name: '5페이지보다 적음', args: { page: 2, lastPage: 3 } }
