import Image from 'next/image'

interface EmptyBooksProps {
  message: string
}

export const EmptyBooks = ({ message }: EmptyBooksProps) => {
  // 본문의 아래 여백(`pb-80`)까지 채워야 위아래 여백이 같다. 화면이 낮으면 36px씩 남긴다. (APP-09)
  return (
    <div className='-mb-80 flex flex-1 flex-col items-center justify-center gap-24 py-36'>
      <Image src='/empty-book.png' alt='' width={80} height={80} loading='eager' />
      <p className='text-body-md-regular text-secondary'>{message}</p>
    </div>
  )
}
