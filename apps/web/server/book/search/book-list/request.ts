import 'server-only'

import { z } from 'zod'

import {
  MAX_PAGE,
  PAGE_SIZE,
  SEARCH_TARGETS,
} from '@/server/book/search/book-list/constant'
import type { BookListRequest } from '@/server/book/search/book-list/contract'
import { BffError } from '@/server/common/error'

const requestSchema = z.object({
  query: z.string().trim().min(1),
  target: z.enum(SEARCH_TARGETS).optional(),
  page: z.coerce.number().int().min(1).max(MAX_PAGE),
})

export const parseRequest = (searchParams: URLSearchParams): BookListRequest => {
  const result = requestSchema.safeParse(Object.fromEntries(searchParams))
  if (!result.success) throw new BffError('INVALID_REQUEST', { cause: result.error })
  return result.data
}

export const createKakaoParams = ({ query, target, page }: BookListRequest) => ({
  query,
  target,
  page,
  size: PAGE_SIZE,
})
