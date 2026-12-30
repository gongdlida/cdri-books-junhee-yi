import 'server-only'

import { z } from 'zod'

const linkSchema = z.url({ protocol: /^https?$/ })
const textSchema = z.string().regex(/\S/)

/** 없거나 잘못된 값이 있어도 책을 빼지 않고 없는 값으로 받는다. (COMMON-18) */
const bookSchema = z.object({
  title: textSchema.nullable().catch(null),
  // 빈 이름만 있으면 저자가 없는 책이다.
  authors: z
    .array(z.string())
    .catch([])
    .transform((names) => names.filter((name) => name.trim() !== '')),
  publisher: textSchema.nullable().catch(null),
  url: linkSchema.nullable().catch(null),
  thumbnail: linkSchema.nullable().catch(null),
  contents: textSchema.nullable().catch(null),
  price: z.number().positive().nullable().catch(null),
  sale_price: z.number().nullable().catch(null),
  isbn: z.string().catch(''),
})

/** 책이 아닌 값은 모든 정보가 없는 책으로 받는다. (COMMON-18) */
const documentSchema = bookSchema.catch(bookSchema.parse({}))

export const bookSearchSchema = z.object({
  meta: z.object({
    total_count: z.number().int().nonnegative(),
    is_end: z.boolean(),
  }),
  documents: z.array(documentSchema),
})

export type KakaoBook = z.infer<typeof bookSchema>

export type KakaoBookSearch = z.infer<typeof bookSearchSchema>

export const errorSchema = z.object({ code: z.number() })
