import { openDB } from 'idb'
import type { IDBPDatabase } from 'idb'

import { FAVORITED_AT_INDEX, FAVORITES_STORE } from '@/database/favorites/schema'
import type { FavoritesSchema } from '@/database/favorites/schema'
import { SEARCH_HISTORY_STORE, SEARCHED_AT_INDEX } from '@/database/searchHistory/schema'
import type { SearchHistorySchema } from '@/database/searchHistory/schema'

type Schema = SearchHistorySchema & FavoritesSchema

let connection: Promise<IDBPDatabase<Schema>> | undefined

/** 닫혔거나 열지 못한 연결을 들고 있으면 새로고침할 때까지 다시 열지 못한다. */
const forgetConnection = () => {
  connection = undefined
}

/** 처음 부를 때 한 번만 열고, 그 뒤로는 같은 연결을 쓴다. */
export const openDatabase = () => {
  connection ??= openDB<Schema>('certicos-books', 2, {
    // 이미 있는 저장소를 다시 만들면 실패하므로, 쓰던 버전에 없는 것만 만든다.
    upgrade: (database, oldVersion) => {
      if (oldVersion < 1) {
        const store = database.createObjectStore(SEARCH_HISTORY_STORE, {
          keyPath: ['userId', 'keyword'],
        })
        store.createIndex(SEARCHED_AT_INDEX, ['userId', 'searchedAt'])
      }
      if (oldVersion < 2) {
        const store = database.createObjectStore(FAVORITES_STORE, {
          keyPath: ['userId', 'bookKey'],
        })
        store.createIndex(FAVORITED_AT_INDEX, ['userId', 'favoritedAt'])
      }
    },
    // 닫지 않으면 다른 탭이 새 버전의 DB를 열지 못하고 기다린다.
    blocking: () => {
      void connection?.then((database) => database.close())
      forgetConnection()
    },
    // 사용자가 브라우저의 데이터를 지우면 브라우저가 연결을 닫는다.
    terminated: forgetConnection,
  }).catch((error: unknown) => {
    forgetConnection()
    throw error
  })
  return connection
}
