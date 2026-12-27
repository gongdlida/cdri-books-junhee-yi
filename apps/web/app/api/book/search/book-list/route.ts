import { handleBookList } from '@/server/book/search/book-list/handler'
import { createRoute } from '@/server/common/route'

export const GET = createRoute(handleBookList)
