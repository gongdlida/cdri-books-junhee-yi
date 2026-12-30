import type { Meta, StoryObj } from '@storybook/react-vite'

import { Input } from './Input'

const meta = {
  title: '입력창',
  component: Input,
  args: { 'aria-label': '검색어', placeholder: '검색어를 입력하세요', variant: 'round' },
} satisfies Meta<typeof Input>

export default meta

type Story = StoryObj<typeof meta>

export const Round: Story = { name: '둥근 모양' }

export const RoundWithIcon: Story = {
  name: '둥근 모양, 아이콘 자리',
  args: { icon: <span aria-hidden>●</span> },
}

export const RoundWithButton: Story = {
  name: '둥근 모양, 버튼 자리',
  args: {
    hasButton: true,
    defaultValue: '긴 검색어가 오른쪽 끝의 버튼 자리를 넘지 않는다',
  },
}

export const WithLabel: Story = {
  name: '이름이 보이는 입력창',
  args: { label: '검색어', 'aria-label': undefined },
}

export const Underline: Story = { name: '밑줄', args: { variant: 'underline' } }
