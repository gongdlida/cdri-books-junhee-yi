import { openDB } from 'idb'
import type { IDBPDatabase } from 'idb'

import type { Favorite } from '@/database/favorites/storage'

type Schema = {
  searchHistory: {
    key: [userId: string, keyword: string]
    value: { userId: string; keyword: string; searchedAt: number }
    indexes: { searchedAt: [userId: string, searchedAt: number] }
  }
  favorites: {
    key: [userId: string, bookKey: string]
    value: Favorite
    indexes: { favoritedAt: [userId: string, favoritedAt: number] }
  }
}

let connection: Promise<IDBPDatabase<Schema>> | undefined

/** 처음 부를 때 한 번만 열고, 그 뒤로는 같은 연결을 쓴다. */
export const openDatabase = () => {
  connection ??= openDB<Schema>('certicos-books', 2, {
    // 이미 있는 저장소를 다시 만들면 실패하므로, 쓰던 버전에 없는 것만 만든다.
    upgrade: (database, oldVersion) => {
      if (oldVersion < 1) {
        const store = database.createObjectStore('searchHistory', {
          keyPath: ['userId', 'keyword'],
        })
        store.createIndex('searchedAt', ['userId', 'searchedAt'])
      }
      if (oldVersion < 2) {
        const store = database.createObjectStore('favorites', {
          keyPath: ['userId', 'bookKey'],
        })
        store.createIndex('favoritedAt', ['userId', 'favoritedAt'])
      }
    },
    // 닫지 않으면 다른 탭이 새 버전의 DB를 열지 못하고 기다린다.
    blocking: () => void connection?.then((database) => database.close()),
  })
  return connection
}
