import { openDatabase } from '@/database/shared/openDatabase'

const MAX_KEYWORDS = 8

/** 한 사용자의 기록 전체. 오래된 것부터 읽힌다. */
const createUserRange = (userId: string) =>
  IDBKeyRange.bound([userId, -Infinity], [userId, Infinity])

/** 최근에 검색한 것부터 준다. (D-06) */
export const getSearchHistory = async (userId: string) => {
  const database = await openDatabase()
  const rows = await database.getAllFromIndex(
    'searchHistory',
    'searchedAt',
    createUserRange(userId),
  )
  return rows.map(({ keyword }) => keyword).reverse()
}

/** 이미 있는 검색어는 검색한 시각만 바뀌어 맨 위로 올라간다. (D-05) */
export const addSearchKeyword = async (userId: string, keyword: string) => {
  const database = await openDatabase()
  const transaction = database.transaction('searchHistory', 'readwrite')
  const { store } = transaction

  const save = async () => {
    await store.put({ userId, keyword, searchedAt: Date.now() })
    const keys = await store.index('searchedAt').getAllKeys(createUserRange(userId))
    await Promise.all(keys.slice(0, -MAX_KEYWORDS).map((key) => store.delete(key)))
  }
  await Promise.all([save(), transaction.done])
}

export const removeSearchKeyword = async (userId: string, keyword: string) => {
  const database = await openDatabase()
  // idb의 한 번에 하는 함수는 트랜잭션이 끝날 때까지 기다린다.
  await database.delete('searchHistory', [userId, keyword])
}
