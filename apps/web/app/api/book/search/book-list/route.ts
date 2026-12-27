import { handleBookList } from '@/server/book/search/book-list/handler'
import { logFailure } from '@/server/common/log'
import { createErrorResponse } from '@/server/common/response'

export const GET = async (request: Request) => {
  const startedAt = performance.now()

  try {
    return Response.json(await handleBookList(request))
  } catch (error) {
    logFailure(request, error, startedAt)
    return createErrorResponse(error)
  }
}
