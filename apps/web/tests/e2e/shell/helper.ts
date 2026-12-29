import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const getMenu = (page: Page, name: string) =>
  page.getByRole('navigation', { name: '메뉴' }).getByRole('link', { name })

export const getLogo = (page: Page) => page.getByRole('link', { name: 'CERTICOS BOOKS' })

export const getResetDialog = (page: Page) =>
  page.getByRole('dialog', { name: '검색을 초기화할까요?' })

export const getDialogButton = (page: Page, name: '유지' | '초기화') =>
  getResetDialog(page).getByRole('button', { name })

/** 로고를 누르고, 묻는 다이얼로그에서 초기화를 누른다. */
export const resetFromLogo = async (page: Page) => {
  await getLogo(page).click()
  await getDialogButton(page, '초기화').click()
  await expect(getResetDialog(page)).toBeHidden()
}

export const getUnexpectedErrorText = (page: Page) =>
  page.getByText('화면을 불러오지 못했어요')
