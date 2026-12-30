import { Button } from '@repo/ui/button'
import { HeartIcon } from '@repo/ui/icons/heartIcon'

import {
  favoriteButtonVariants,
  heartVariants,
} from '@/features/book/shared/components/elements/FavoriteButton/favoriteButton.variants'
import { useSaveFavoriteMutation } from '@/features/book/shared/hooks/mutations'
import { useIsFavoriteQuery } from '@/features/book/shared/hooks/queries'
import { createFavorite, isUsable } from '@/features/book/shared/transform'
import type { Book } from '@/server/book/search/book-list/contract'

interface FavoriteButtonProps {
  book: Book
  isLarge: boolean
}

/** 표지의 오른쪽 위에 겹치는 하트. 찜한 책인지 읽기 전에는 보이지 않는다. (COMMON-12) */
export const FavoriteButton = ({ book, isLarge }: FavoriteButtonProps) => {
  const { isFavorite, isPending } = useIsFavoriteQuery(book.id)
  const { mutate: saveFavorite } = useSaveFavoriteMutation(book)

  if (isPending) return null

  return (
    <Button
      variant='text'
      size='xs'
      disabled={!isUsable(book)}
      aria-label='찜하기'
      aria-pressed={isFavorite}
      onClick={() =>
        saveFavorite({ favorite: isFavorite ? null : createFavorite(book, Date.now()) })
      }
      className={favoriteButtonVariants({ isLarge })}
    >
      <HeartIcon className={heartVariants({ isLarge, isFavorite })} />
    </Button>
  )
}
