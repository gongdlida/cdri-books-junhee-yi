import { expect, test } from '@playwright/test'

import { getMenu } from '@/tests/e2e/shell/helper'

test('COMMON-15-1 두 페이지의 탭 제목이 서로 다르고 페이지 이름으로 시작한다', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('도서 검색 | CERTICOS BOOKS')
  await getMenu(page, '내가 찜한 책').click()
  await expect(page).toHaveTitle('내가 찜한 책 | CERTICOS BOOKS')
})

// 탭 아이콘은 화면에 없어 역할이나 글자로 찾을 수 없다. 처음 받은 HTML에서 읽는다.
test('COMMON-15-2 두 페이지의 탭에 아이콘이 있고, 아이콘을 불러올 때 오류가 나지 않는다', async ({
  request,
}) => {
  for (const address of ['/', '/favorites']) {
    const html = await (await request.get(address)).text()
    const iconAddress = /<link rel="icon" href="([^"]+)"/.exec(html)?.[1]
    if (!iconAddress) throw new Error('탭 아이콘이 없습니다.')

    const icon = await request.get(iconAddress)
    expect(icon.ok()).toBe(true)
    expect(icon.headers()['content-type']).toMatch(/^image\//)
  }
})
