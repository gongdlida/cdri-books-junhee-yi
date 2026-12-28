import Image from 'next/image'
import { useState } from 'react'

interface OriginalCoverProps {
  src: string
}

/** 작은 그림 위에 겹친다. 다 받을 때까지 숨겨, 그동안과 받지 못했을 때는 아래의 그림이 보인다. (COMMON-14) */
export const OriginalCover = ({ src }: OriginalCoverProps) => {
  const [isLoaded, setIsLoaded] = useState(false)

  return (
    // Kakao의 작은 그림은 모두 120×174px이다. 비율이 같아야 원본으로 바뀔 때 표지가 움직이지 않는다. (COMMON-14)
    <div className='absolute inset-y-0 left-0 aspect-120/174'>
      <Image
        src={src}
        alt=''
        // 크기를 직접 주면 원본과 비율이 다를 때 next/image가 개발 모드에서 경고한다.
        fill
        unoptimized
        loading='eager'
        hidden={!isLoaded}
        onLoad={() => setIsLoaded(true)}
      />
    </div>
  )
}
