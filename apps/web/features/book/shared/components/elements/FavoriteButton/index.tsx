import { Button } from '@repo/ui/button'
import { EmptyHeartIcon } from '@repo/ui/icons/emptyHeartIcon'
import { FilledHeartIcon } from '@repo/ui/icons/filledHeartIcon'

import { useSaveFavoriteMutation } from '@/features/book/shared/hooks/mutations'
import { useIsFavoriteQuery } from '@/features/book/shared/hooks/queries'
import { createFavorite } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

import { favoriteButtonVariants, heartVariants } from './favoriteButton.variants'

interface FavoriteButtonProps {
  book: Book
  isLarge: boolean
}

/** 표지의 오른쪽 위에 겹치는 하트. 찜한 책인지 읽기 전에는 보이지 않는다. (COMMON-12) */
export const FavoriteButton = ({ book, isLarge }: FavoriteButtonProps) => {
  const { isFavorite, isPending } = useIsFavoriteQuery(book.id)
  const { mutate: saveFavorite } = useSaveFavoriteMutation(book.id)

  if (isPending) return null

  const HeartIcon = isFavorite ? FilledHeartIcon : EmptyHeartIcon

  return (
    <Button
      variant='text'
      size='xs'
      aria-label='찜하기'
      aria-pressed={isFavorite}
      onClick={() => saveFavorite(isFavorite ? null : createFavorite(book, Date.now()))}
      className={favoriteButtonVariants({ isLarge })}
    >
      <HeartIcon className={heartVariants({ isLarge, isFavorite })} />
    </Button>
  )
}
