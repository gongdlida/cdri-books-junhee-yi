import Image from 'next/image'
import { useState } from 'react'

interface BookCoverProps {
  thumbnail: string
  isLarge: boolean
}

export const BookCover = ({ thumbnail, isLarge }: BookCoverProps) => {
  const [isBroken, setIsBroken] = useState(false)

  return (
    <div
      className={
        isLarge
          ? 'relative aspect-3/4 w-full max-w-210 shrink-0'
          : 'relative aspect-48/68 w-48 shrink-0'
      }
    >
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
          className={isLarge ? 'object-contain object-left' : 'object-contain'}
        />
      )}
    </div>
  )
}
