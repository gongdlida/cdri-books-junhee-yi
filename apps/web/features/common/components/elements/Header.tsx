'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { MENUS } from '../../constant'

export const Header = () => {
  const pathname = usePathname()

  return (
    <header className='mx-auto flex max-w-1200 flex-col items-center gap-20 px-16 py-24 md:grid md:grid-cols-[1fr_auto_1fr]'>
      <Link href='/' className='text-title-lg-bold text-heading md:justify-self-start'>
        CERTICOS BOOKS
      </Link>
      <nav aria-label='메뉴' className='flex gap-32 md:gap-56'>
        {MENUS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            className='border-b border-transparent py-4 text-body-lg-regular aria-[current=page]:border-primary'
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
