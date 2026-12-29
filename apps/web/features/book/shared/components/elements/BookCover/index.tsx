import Image from 'next/image'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { coverVariants } from '@/features/book/shared/components/elements/BookCover/bookCover.variants'
import { OriginalCover } from '@/features/book/shared/components/elements/OriginalCover'

interface BookCoverProps {
  thumbnail: string
  originalCover: string | null
  isLarge: boolean
  /** 표지 위에 겹쳐 놓을 것 */
  children: ReactNode
}

export const BookCover = ({
  thumbnail,
  originalCover,
  isLarge,
  children,
}: BookCoverProps) => {
  const [isBroken, setIsBroken] = useState(false)

  return (
    <div className={coverVariants({ isLarge })}>
      {isBroken ? (
        <div className='size-full bg-secondary' />
      ) : (
        <Image
          src={thumbnail}
          alt=''
          fill
          // 배포할 곳의 이미지 변환 한도를 넘으면 새 표지가 보이지 않는다.
          unoptimized
          loading='eager'
          onError={() => setIsBroken(true)}
          className='object-contain'
        />
      )}
      {isLarge && originalCover && <OriginalCover src={originalCover} />}
      {children}
    </div>
  )
}
