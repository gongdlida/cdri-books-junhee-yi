import { expect, test } from 'vitest'

import { formatNumber } from '@/features/common/transform'

test.each([
  [0, '0'],
  [999, '999'],
  [1000, '1,000'],
  [1234567, '1,234,567'],
])('숫자 %i은 %s로 보여준다', (value, expected) => {
  expect(formatNumber(value)).toBe(expected)
})
