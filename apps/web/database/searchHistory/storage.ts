import { SEARCH_HISTORY_STORE, SEARCHED_AT_INDEX } from '@/database/searchHistory/schema'
import { createUserRange } from '@/database/shared/createUserRange'
import { openDatabase } from '@/database/shared/openDatabase'

const MAX_KEYWORDS = 8

/** 최근에 검색한 것부터 준다. (D-06) */
export const getSearchHistory = async (userId: string) => {
  const database = await openDatabase()
  const rows = await database.getAllFromIndex(
    SEARCH_HISTORY_STORE,
    SEARCHED_AT_INDEX,
    createUserRange(userId),
  )
  return rows.map(({ keyword }) => keyword).reverse()
}

/** 이미 있는 검색어는 검색한 시각만 바뀌어 맨 위로 올라간다. (D-05) */
export const addSearchKeyword = async (userId: string, keyword: string) => {
  // 저장소가 늦게 열려도 검색한 순서가 남게 먼저 잰다.
  const searchedAt = Date.now()
  const database = await openDatabase()
  const transaction = database.transaction(SEARCH_HISTORY_STORE, 'readwrite')
  const { store } = transaction

  const save = async () => {
    await store.put({ userId, keyword, searchedAt })
    const keys = await store.index(SEARCHED_AT_INDEX).getAllKeys(createUserRange(userId))
    await Promise.all(keys.slice(0, -MAX_KEYWORDS).map((key) => store.delete(key)))
  }
  await Promise.all([save(), transaction.done])
}

export const removeSearchKeyword = async (userId: string, keyword: string) => {
  const database = await openDatabase()
  // idb의 한 번에 하는 함수는 트랜잭션이 끝날 때까지 기다린다.
  await database.delete(SEARCH_HISTORY_STORE, [userId, keyword])
}
