import { cva } from 'class-variance-authority'
import Image from 'next/image'
import { useState } from 'react'

// 원본과 작은 그림은 비율이 조금 달라, 배경이 없으면 아래의 작은 그림이 비어져 나온다.
const originalVariants = cva('bg-page object-contain object-left', {
  variants: {
    isLoaded: {
      false: 'invisible',
    },
  },
})

interface OriginalCoverProps {
  src: string
}

/** 작은 그림 위에 겹친다. 다 받을 때까지 숨겨, 그동안과 받지 못했을 때는 아래의 그림이 보인다. (COMMON-14) */
export const OriginalCover = ({ src }: OriginalCoverProps) => {
  const [isLoaded, setIsLoaded] = useState(false)

  return (
    <Image
      src={src}
      alt=''
      fill
      // 배포할 곳의 이미지 변환 한도를 넘으면 새 표지가 보이지 않는다.
      unoptimized
      loading='eager'
      onLoad={() => setIsLoaded(true)}
      className={originalVariants({ isLoaded })}
    />
  )
}
