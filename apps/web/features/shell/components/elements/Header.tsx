import { HeaderLinks } from '@/features/shell/components/elements/HeaderLinks'

export const Header = () => {
  // 본문과 달리 양옆 여백을 포함한 폭이 최대 1200px이다. (D-16)
  return (
    <header className='mx-auto flex max-w-1200 flex-col items-center gap-16 px-16 py-24 md:grid md:min-h-80 md:grid-cols-[1fr_auto_1fr] md:py-0'>
      <HeaderLinks />
    </header>
  )
}
