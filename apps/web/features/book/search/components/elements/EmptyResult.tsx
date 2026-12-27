import Image from 'next/image'

export const EmptyResult = () => {
  return (
    <div className='flex flex-col items-center gap-24 py-120'>
      <Image src='/empty-book.png' alt='' width={80} height={80} loading='eager' />
      <p className='text-body-md-regular text-secondary'>검색된 결과가 없습니다.</p>
    </div>
  )
}
