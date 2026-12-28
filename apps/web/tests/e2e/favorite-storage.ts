import type { Page } from '@playwright/test'

type Failure = { method: 'put' | 'delete'; bookKey: string }

/** 찜의 저장이 wait(기본 0.3초) 뒤에 끝나게 한다. failures에 적은 저장은 한 번씩 실패한다. */
export const slowDownSaving = (page: Page, failures: Failure[] = [], wait = 300) =>
  page.addInitScript(
    ({ remaining, wait }) => {
      const delay = (target: EventTarget, types: string[]) => {
        for (const type of types) {
          target.addEventListener(type, (event) => {
            if (!event.isTrusted) return
            event.stopImmediatePropagation()
            setTimeout(() => target.dispatchEvent(new Event(type)), wait)
          })
        }
      }

      const open = IDBDatabase.prototype.transaction
      IDBDatabase.prototype.transaction = function (...args) {
        const transaction = open.apply(this, args)
        const isSaving = transaction.objectStoreNames.contains('favorites')
        if (isSaving && transaction.mode === 'readwrite') {
          delay(transaction, ['complete', 'abort'])
        }
        return transaction
      }

      const failOnce = (
        request: IDBRequest,
        transaction: IDBTransaction,
        { method, bookKey }: Failure,
      ) => {
        const index = remaining.findIndex(
          (failure) => failure.method === method && failure.bookKey === bookKey,
        )
        if (index === -1) return
        remaining.splice(index, 1)
        delay(request, ['success', 'error'])
        transaction.abort()
      }

      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        const request = put.apply(this, args)
        failOnce(request, this.transaction, { method: 'put', bookKey: args[0].bookKey })
        return request
      }
      const remove = IDBObjectStore.prototype.delete
      IDBObjectStore.prototype.delete = function (...args) {
        const request = remove.apply(this, args)
        const bookKey = Array.isArray(args[0]) ? String(args[0][1]) : ''
        failOnce(request, this.transaction, { method: 'delete', bookKey })
        return request
      }
    },
    { remaining: failures, wait },
  )

/** 찜을 읽는 것만 앞에서부터 count번 실패하게 한다. 저장은 된다. */
export const breakReading = (page: Page, count: number) =>
  page.addInitScript((max) => {
    const getAll = IDBIndex.prototype.getAll
    let failed = 0
    IDBIndex.prototype.getAll = function (...args) {
      if (this.objectStore.name === 'favorites' && failed < max) {
        failed += 1
        throw new Error('찜을 읽을 수 없습니다.')
      }
      return getAll.apply(this, args)
    }
  }, count)

/** 저장소가 1.5초 뒤에 열리게 한다. */
export const slowDownOpening = (page: Page) =>
  page.addInitScript(() => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args)
      request.addEventListener('success', (event) => {
        if (!event.isTrusted) return
        event.stopImmediatePropagation()
        setTimeout(() => request.dispatchEvent(new Event('success')), 1500)
      })
      return request
    }
  })
