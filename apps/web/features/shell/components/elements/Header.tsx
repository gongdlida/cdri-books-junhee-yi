import { HeaderLinks } from '@/features/shell/components/elements/HeaderLinks'

export const Header = () => {
  // 로고와 메뉴가 목록의 양 끝에 맞도록 본문과 폭, 양옆 여백을 같게 둔다. (D-16)
  // `w-full`이 없으면 레이아웃의 세로 배치 안에서 폭이 내용만큼 줄어 로고와 메뉴가 가운데로 모인다.
  return (
    <header className='mx-auto flex w-full max-w-992 flex-col items-center gap-16 px-16 py-24 md:min-h-80 md:flex-row md:justify-between md:py-0'>
      <HeaderLinks />
    </header>
  )
}
