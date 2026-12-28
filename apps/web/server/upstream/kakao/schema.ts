import 'server-only'

import { z } from 'zod'

const linkSchema = z.url({ protocol: /^https?$/ })
const textSchema = z.string().regex(/\S/)

/** 통과하지 못한 책은 목록에서 뺀다. (COMMON-18) */
export const bookSchema = z.object({
  thumbnail: linkSchema,
  title: textSchema,
  authors: z.array(z.string()).refine((names) => names.some((name) => name.trim())),
  publisher: textSchema,
  contents: textSchema,
  price: z.number().positive(),
  url: linkSchema,
  // 없거나 잘못돼도 책을 빼지 않는 값이다.
  sale_price: z.number().nullable().catch(null),
  isbn: z.string().catch(''),
})

/** 뺀 책의 기록에 받은 그대로 적으려고 형식을 확인하지 않는다. */
export const droppedBookSchema = z.object({
  title: z.unknown().optional(),
  isbn: z.unknown().optional(),
})

export const bookSearchSchema = z.object({
  meta: z.object({
    total_count: z.number().int().nonnegative(),
    is_end: z.boolean(),
  }),
  // 형식이 잘못된 책 하나 때문에 전체가 실패하지 않게, 책은 한 권씩 따로 확인한다.
  documents: z.array(z.unknown()),
})

export type KakaoBook = z.infer<typeof bookSchema>

export type KakaoBookSearch = {
  meta: z.infer<typeof bookSearchSchema>['meta']
  documents: KakaoBook[]
}

export const errorSchema = z.object({ code: z.number() })
