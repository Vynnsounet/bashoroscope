/** Stockage des photos (trop lourdes pour localStorage). */
const DB = 'glow-db'
const ST = 'photos'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(ST)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => {
    const req = fn(db.transaction(ST, mode).objectStore(ST))
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

const cache = new Map<string, string>()
export const photoPut = (id: string, dataUrl: string) => { cache.set(id, dataUrl); return run('readwrite', (s) => s.put(dataUrl, id)) }
export const photoDel = (id: string) => { cache.delete(id); return run('readwrite', (s) => s.delete(id)) }
export async function photoGet(id: string): Promise<string | undefined> {
  if (cache.has(id)) return cache.get(id)
  const v = (await run<string | undefined>('readonly', (s) => s.get(id))) as string | undefined
  if (v) cache.set(id, v)
  return v
}

/** Redimensionne une image (côté max 720 px) en JPEG. */
export function resizeImage(file: File, max = 720): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      res(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')) }
    img.src = url
  })
}
