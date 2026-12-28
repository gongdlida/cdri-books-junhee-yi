import Image from 'next/image'
import { useState } from 'react'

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
      // Kakao의 작은 그림은 모두 이 크기다. 비율이 같아야 원본으로 바뀔 때 표지가 움직이지 않는다. (COMMON-14)
      width={120}
      height={174}
      unoptimized
      loading='eager'
      hidden={!isLoaded}
      onLoad={() => setIsLoaded(true)}
      className='absolute top-0 left-0 aspect-120/174 h-full w-auto'
    />
  )
}
