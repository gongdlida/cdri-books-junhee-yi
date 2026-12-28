import Image from 'next/image'

interface EmptyBooksProps {
  message: string
}

export const EmptyBooks = ({ message }: EmptyBooksProps) => {
  return (
    <div className='flex flex-col items-center gap-24 py-120'>
      <Image src='/empty-book.png' alt='' width={80} height={80} loading='eager' />
      <p className='text-body-md-regular text-secondary'>{message}</p>
    </div>
  )
}
