import 'server-only'

import { searchBooks } from '@/server/upstream/kakao/call'

import { createBookListResponse } from './assemble'
import { createKakaoParams, parseRequest } from './request'

export const getBookList = async (request: Request) => {
  const bookListRequest = parseRequest(new URL(request.url).searchParams)
  const result = await searchBooks(createKakaoParams(bookListRequest))
  return createBookListResponse(result, bookListRequest.page)
}
