import { expect, test } from 'vitest'

import { createSaveFailureMessage } from '@/features/book/shared/transform'

test('저장하지 못했을 때의 문구에 책 제목이 있고, 찜과 해제를 구분한다', () => {
  expect(createSaveFailureMessage('책 제목', true)).toBe("'책 제목' 책을 찜하지 못했어요")
  expect(createSaveFailureMessage('책 제목', false)).toBe(
    "'책 제목'의 찜을 해제하지 못했어요",
  )
})
