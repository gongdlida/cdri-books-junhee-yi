// 앱을 실행할 때 `node --import`로 먼저 불러와, 앱의 코드를 고치지 않고 Kakao의 응답만 바꾼다.
import { setTimeout as wait } from 'node:timers/promises'

import { createKakaoResponse } from './kakao-books.mts'

/** 실제로 잰 가운데 값이다. 앞뒤를 비교할 수 있게 고정한다. (#109) */
const RESPONSE_MS = 70

const originalFetch = globalThis.fetch

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.hostname !== 'dapi.kakao.com') return originalFetch(input, init)

  await wait(RESPONSE_MS)
  return Response.json(createKakaoResponse(Number(url.searchParams.get('page'))))
}
