import type { AtlasState } from '@/types/atlas'
import type { BackupSnapshot, StorageAdapter } from './types'

const DB_NAME = 'atlas_life_os_db'
const DB_VERSION = 1
const WORKSPACE_STORE = 'workspace'
const BACKUPS_STORE = 'backups'
const WORKSPACE_KEY = 'current'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(WORKSPACE_STORE)) {
        db.createObjectStore(WORKSPACE_STORE)
      }
      if (!db.objectStoreNames.contains(BACKUPS_STORE)) {
        db.createObjectStore(BACKUPS_STORE, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
  })
}

export function createIndexedDbAdapter(): StorageAdapter {
  return {
    kind: 'indexeddb',
    label: 'IndexedDB (Offline Local Database)',

    async loadState(): Promise<AtlasState | null> {
      const db = await openDatabase()
      return new Promise((resolve, reject) => {
        const tx = db.transaction(WORKSPACE_STORE, 'readonly')
        const store = tx.objectStore(WORKSPACE_STORE)
        const req = store.get(WORKSPACE_KEY)
        req.onsuccess = () => resolve((req.result as AtlasState | undefined) ?? null)
        req.onerror = () => reject(req.error)
      })
    },

    async saveState(state: AtlasState): Promise<void> {
      const db = await openDatabase()
      return new Promise((resolve, reject) => {
        const tx = db.transaction(WORKSPACE_STORE, 'readwrite')
        const store = tx.objectStore(WORKSPACE_STORE)
        const req = store.put(state, WORKSPACE_KEY)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    },

    async listBackups(): Promise<BackupSnapshot[]> {
      const db = await openDatabase()
      return new Promise((resolve, reject) => {
        const tx = db.transaction(BACKUPS_STORE, 'readonly')
        const store = tx.objectStore(BACKUPS_STORE)
        const req = store.getAll()
        req.onsuccess = () => {
          const items = (req.result as BackupSnapshot[] | undefined) ?? []
          resolve(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
        }
        req.onerror = () => reject(req.error)
      })
    },

    async saveBackup(snapshot: BackupSnapshot): Promise<void> {
      const db = await openDatabase()
      return new Promise((resolve, reject) => {
        const tx = db.transaction(BACKUPS_STORE, 'readwrite')
        const store = tx.objectStore(BACKUPS_STORE)
        const req = store.put(snapshot)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    },

    async deleteBackup(id: string): Promise<void> {
      const db = await openDatabase()
      return new Promise((resolve, reject) => {
        const tx = db.transaction(BACKUPS_STORE, 'readwrite')
        const store = tx.objectStore(BACKUPS_STORE)
        const req = store.delete(id)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    },
  }
}
