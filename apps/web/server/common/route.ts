import 'server-only'

import { logFailure } from '@/server/common/log'
import { createErrorResponse } from '@/server/common/response'

export const createRoute =
  (handler: (request: Request) => Promise<unknown>) => async (request: Request) => {
    const startedAt = performance.now()

    try {
      return Response.json(await handler(request))
    } catch (error) {
      logFailure(request, error, startedAt)
      return createErrorResponse(error)
    }
  }
