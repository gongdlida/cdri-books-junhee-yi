import { openDB } from 'idb'
import type { IDBPDatabase } from 'idb'

type Schema = {
  searchHistory: {
    key: [userId: string, keyword: string]
    value: { userId: string; keyword: string; searchedAt: number }
    indexes: { searchedAt: [userId: string, searchedAt: number] }
  }
}

let connection: Promise<IDBPDatabase<Schema>> | undefined

/** 처음 부를 때 한 번만 열고, 그 뒤로는 같은 연결을 쓴다. */
export const openDatabase = () => {
  connection ??= openDB<Schema>('certicos-books', 1, {
    upgrade: (database) => {
      const store = database.createObjectStore('searchHistory', {
        keyPath: ['userId', 'keyword'],
      })
      store.createIndex('searchedAt', ['userId', 'searchedAt'])
    },
    // 닫지 않으면 다른 탭이 새 버전의 DB를 열지 못하고 기다린다.
    blocking: () => void connection?.then((database) => database.close()),
  })
  return connection
}
