/** Cache chave/valor persistente em IndexedDB (aceita objetos grandes, ex.: imagens em data URL). */
const DB = 'carolina-cache';
const STORE = 'kv';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export const cacheStore = {
  async get<T>(key: string): Promise<T | undefined> {
    try { return await run<T | undefined>('readonly', (s) => s.get(key)); } catch { return undefined; }
  },
  async set(key: string, value: unknown): Promise<void> {
    try { await run('readwrite', (s) => s.put(value, key)); } catch { /* cache é opcional */ }
  },
  async delete(key: string): Promise<void> {
    try { await run('readwrite', (s) => s.delete(key)); } catch { /* ignora */ }
  },
};
