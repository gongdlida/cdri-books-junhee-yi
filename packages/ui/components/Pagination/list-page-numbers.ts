const VISIBLE_COUNT = 5

/** 현재 페이지를 가운데에 둔다. 처음과 끝에서는 남은 번호로 채운다. */
export const listPageNumbers = (page: number, lastPage: number) => {
  const count = Math.min(VISIBLE_COUNT, lastPage)
  const centered = page - Math.floor(VISIBLE_COUNT / 2)
  const first = Math.max(1, Math.min(centered, lastPage - count + 1))
  return Array.from({ length: count }, (_, offset) => first + offset)
}
