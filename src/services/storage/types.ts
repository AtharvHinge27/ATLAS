import type { AtlasState } from '@/types/atlas'

export type StorageBackendKind =
  | 'tauri-sqlite'
  | 'capacitor-sqlite'
  | 'indexeddb'
  | 'localstorage'

export interface BackupSummary {
  subjects: number
  habits: number
  goals: number
  studySessions: number
  journalEntries: number
}

export interface BackupSnapshot {
  id: string
  createdAt: string
  reason: 'auto-before-restore' | 'auto-before-clear' | 'manual'
  label: string
  summary: BackupSummary
  data: AtlasState
}

export interface StorageAdapter {
  kind: StorageBackendKind
  label: string
  loadState: () => Promise<AtlasState | null>
  saveState: (state: AtlasState) => Promise<void>
  listBackups: () => Promise<BackupSnapshot[]>
  saveBackup: (snapshot: BackupSnapshot) => Promise<void>
  deleteBackup: (id: string) => Promise<void>
}
