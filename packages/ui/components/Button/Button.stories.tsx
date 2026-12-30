import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button, buttonVariants } from './Button'

const meta = {
  title: '버튼',
  component: Button,
  args: { children: '버튼', variant: 'primary', size: 'md' },
} satisfies Meta<typeof Button>

export default meta

type Story = StoryObj<typeof meta>

export const Primary: Story = { name: '파란색' }

export const PrimarySmall: Story = { name: '파란색, 작은 크기', args: { size: 'sm' } }

export const PrimaryOutline: Story = {
  name: '파란 테두리',
  args: { variant: 'primaryOutline' },
}

export const Secondary: Story = { name: '회색', args: { variant: 'secondary' } }

export const Outline: Story = { name: '테두리', args: { variant: 'outline', size: 'sm' } }

export const Text: Story = { name: '글자만', args: { variant: 'text', size: 'xs' } }

export const FullWidth: Story = { name: '폭을 가득 채움', args: { className: 'w-full' } }

export const AsLink: Story = {
  name: '링크에 버튼 모양 입히기',
  render: ({ variant, size, children }) => (
    <a href='https://example.com' className={buttonVariants({ variant, size })}>
      {children}
    </a>
  ),
}

export const Disabled: Story = { name: '누를 수 없음', args: { disabled: true } }
