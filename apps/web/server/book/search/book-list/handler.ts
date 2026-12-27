import 'server-only'

import { searchBooks } from '@/server/upstream/kakao/call'

import { assembleBookList } from './assemble'
import { parseRequest, toKakaoParams } from './request'

export const handleBookList = async (request: Request) => {
  const bookListRequest = parseRequest(new URL(request.url).searchParams)
  const result = await searchBooks(toKakaoParams(bookListRequest))
  return assembleBookList(result, bookListRequest.page)
}
