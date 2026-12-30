/** A small database inside the browser. `rows` holds a copy of the journal, `folders` where backups go. */
type Shelf = 'rows' | 'folders'
let opened: Promise<IDBDatabase> | null = null

const database = () => (opened ??= new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('journal-device', 1)
  request.onupgradeneeded = () => { request.result.createObjectStore('rows'); request.result.createObjectStore('folders') }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => { opened = null; reject(request.error!) }
}))

/** Runs `work` in one transaction and gives its result once everything is written. */
export async function onDevice<T = unknown>(shelf: Shelf, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const transaction = (await database()).transaction(shelf, mode)
  const request = work(transaction.objectStore(shelf))
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request?.result as T)
    transaction.onerror = transaction.onabort = () => reject(transaction.error!)
  })
}
