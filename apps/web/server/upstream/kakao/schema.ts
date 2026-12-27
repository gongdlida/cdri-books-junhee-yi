import 'server-only'

import { z } from 'zod'

const bookSchema = z.object({
  title: z.string().min(1),
  authors: z.array(z.string()),
  url: z.string().min(1),
})

export const bookSearchSchema = z.object({
  meta: z.object({
    total_count: z.number().int().nonnegative(),
    is_end: z.boolean(),
  }),
  // 형식이 잘못된 책 하나 때문에 전체가 실패하지 않게 null로 받는다.
  documents: z.array(bookSchema.nullable().catch(null)),
})

export type KakaoBookSearch = z.infer<typeof bookSearchSchema>

/** 오류에는 errorType과 message, 또는 code와 msg가 온다. */
export const errorSchema = z.object({
  errorType: z.string().optional(),
  code: z.number().optional(),
})
