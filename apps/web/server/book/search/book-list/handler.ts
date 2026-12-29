import 'server-only'

import { createBookListResponse } from '@/server/book/search/book-list/assemble'
import { createKakaoParams, parseRequest } from '@/server/book/search/book-list/request'
import { searchBooks } from '@/server/upstream/kakao/call'

export const getBookList = async (request: Request) => {
  const bookListRequest = parseRequest(new URL(request.url).searchParams)
  const result = await searchBooks(createKakaoParams(bookListRequest))
  return createBookListResponse(result, bookListRequest.page)
}
