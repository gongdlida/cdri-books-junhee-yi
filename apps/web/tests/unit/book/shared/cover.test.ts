import { expect, test } from 'vitest'

import {
  createDocument,
  createKakaoBody,
  mockKakao,
  requestBookList,
  setUpBff,
} from '@/tests/unit/book/helper'

setUpBff()

const ORIGINAL = 't1.daumcdn.net/lbook/image/1?timestamp=20260101'

test.each([
  {
    name: 'http면 https로 바꿔',
    fname: `http://${ORIGINAL}`,
    cover: `https://${ORIGINAL}`,
  },
  {
    name: 'https면 그대로',
    fname: `https://${ORIGINAL}`,
    cover: `https://${ORIGINAL}`,
  },
  { name: '없으면 null로', fname: undefined, cover: null },
  { name: '비어 있으면 null로', fname: '', cover: null },
  { name: '주소가 아니면 null로', fname: 'lbook/image/1', cover: null },
  { name: 'http나 https가 아니면 null로', fname: `ftp://${ORIGINAL}`, cover: null },
])('원본 표지의 주소가 $name 내려준다', async ({ fname, cover }) => {
  const query = fname === undefined ? '' : `?fname=${encodeURIComponent(fname)}`
  const thumbnail = `https://search1.kakaocdn.net/thumb/R120x174.q85/${query}`
  mockKakao(createKakaoBody({ documents: [{ ...createDocument(1), thumbnail }] }))
  const { body } = await requestBookList()
  expect(body.books).toMatchObject([{ thumbnail, originalCover: cover }])
})
