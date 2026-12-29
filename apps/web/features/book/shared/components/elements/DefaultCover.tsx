/** 표지가 없거나 불러오지 못한 책의 기본 표지. 뜻은 옆의 제목이 전하므로 화면 낭독기는 읽지 않는다. (COMMON-14) */
export const DefaultCover = () => {
  return (
    <svg
      viewBox='0 0 120 174'
      fill='none'
      aria-hidden
      className='size-full bg-secondary text-subtitle'
    >
      <path
        d='M60 72c-7-6-17-8-29-8v42c12 0 22 2 29 8 7-6 17-8 29-8V64c-12 0-22 2-29 8Zm0 0v42'
        stroke='currentColor'
        strokeWidth={5}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  )
}
