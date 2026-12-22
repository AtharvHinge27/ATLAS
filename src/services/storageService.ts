import { createDefaultSettings, createDemoState } from '@/data/demoData'
import type { AtlasState } from '@/types/atlas'
import { createIndexedDbAdapter } from './storage/indexedDbAdapter'
import { detectRuntimePlatform } from './storage/platform'
import { createCapacitorSqliteAdapter, createTauriSqliteAdapter } from './storage/sqliteAdapters'
import type { BackupSnapshot, BackupSummary, StorageAdapter } from './storage/types'

const STORAGE_KEY = 'atlas_life_os_v1'
const BACKUPS_FALLBACK_KEY = 'atlas_life_os_backups_v1'

let cachedAdapter: StorageAdapter | null = null

export function normalizeAtlasState(parsed: Partial<AtlasState>): AtlasState {
  const defaultSettings = createDefaultSettings()
  return {
    meta: parsed.meta ?? {
      mode: 'user',
      lastUpdatedAt: new Date().toISOString(),
      version: 1,
    },
    settings: {
      ...defaultSettings,
      ...parsed.settings,
      profile: {
        ...defaultSettings.profile,
        ...parsed.settings?.profile,
      },
      widgets: {
        ...defaultSettings.widgets,
        ...parsed.settings?.widgets,
      },
      pomodoro: {
        ...defaultSettings.pomodoro,
        ...parsed.settings?.pomodoro,
      },
    },
    subjects: parsed.subjects ?? [],
    topics: parsed.topics ?? [],
    studySessions: parsed.studySessions ?? [],
    habits: parsed.habits ?? [],
    habitLogs: parsed.habitLogs ?? [],
    goals: parsed.goals ?? [],
    sleepLogs: parsed.sleepLogs ?? [],
    journalEntries: parsed.journalEntries ?? [],
    calendarEvents: parsed.calendarEvents ?? [],
    focusSessions: parsed.focusSessions ?? [],
    customCategories: parsed.customCategories ?? {
      learning: ['Computer Science', 'Mathematics', 'Engineering', 'Languages', 'Design'],
      habits: ['Health', 'Mindfulness', 'Productivity', 'Fitness', 'Learning'],
      goals: ['Academic', 'Career', 'Personal', 'Fitness', 'Financial'],
    },
  }
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    kind: 'localstorage',
    label: 'Browser LocalStorage',
    async loadState(): Promise<AtlasState | null> {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return null
        return normalizeAtlasState(JSON.parse(raw) as Partial<AtlasState>)
      } catch {
        return null
      }
    },
    async saveState(state: AtlasState): Promise<void> {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch (err) {
        console.error('Failed to write localStorage:', err)
      }
    },
    async listBackups(): Promise<BackupSnapshot[]> {
      try {
        const raw = localStorage.getItem(BACKUPS_FALLBACK_KEY)
        return raw ? (JSON.parse(raw) as BackupSnapshot[]) : []
      } catch {
        return []
      }
    },
    async saveBackup(snapshot: BackupSnapshot): Promise<void> {
      const existing = await this.listBackups()
      const next = [snapshot, ...existing.filter((b) => b.id !== snapshot.id)].slice(0, 8)
      localStorage.setItem(BACKUPS_FALLBACK_KEY, JSON.stringify(next))
    },
    async deleteBackup(id: string): Promise<void> {
      const existing = await this.listBackups()
      localStorage.setItem(
        BACKUPS_FALLBACK_KEY,
        JSON.stringify(existing.filter((b) => b.id !== id)),
      )
    },
  }
}

export function getActiveStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter
  const platform = detectRuntimePlatform()
  if (platform === 'tauri') {
    cachedAdapter = createTauriSqliteAdapter()
  } else if (platform === 'capacitor') {
    cachedAdapter = createCapacitorSqliteAdapter()
  } else if (typeof indexedDB !== 'undefined') {
    cachedAdapter = createIndexedDbAdapter()
  } else {
    cachedAdapter = createLocalStorageAdapter()
  }
  return cachedAdapter
}

export function readLegacyLocalStorage(): AtlasState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normalizeAtlasState(JSON.parse(raw) as Partial<AtlasState>)
  } catch {
    return null
  }
}

export function loadAtlasState(): AtlasState {
  const existing = readLegacyLocalStorage()
  if (existing) return existing
  const initial = createDemoState()
  saveAtlasState(initial)
  return initial
}

export function saveAtlasState(state: AtlasState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (err) {
    console.error('Failed to persist ATLAS snapshot:', err)
  }
}

export async function hydrateAtlasState(): Promise<{
  state: AtlasState
  backendKind: StorageAdapter['kind']
  backendLabel: string
  migratedFromLegacy: boolean
}> {
  const adapter = getActiveStorageAdapter()
  try {
    const stored = await adapter.loadState()
    if (stored) {
      const normalized = normalizeAtlasState(stored)
      saveAtlasState(normalized)
      return {
        state: normalized,
        backendKind: adapter.kind,
        backendLabel: adapter.label,
        migratedFromLegacy: false,
      }
    }

    // Migrate existing localStorage user data cleanly without loss
    const legacy = readLegacyLocalStorage()
    if (legacy) {
      await adapter.saveState(legacy)
      return {
        state: legacy,
        backendKind: adapter.kind,
        backendLabel: adapter.label,
        migratedFromLegacy: true,
      }
    }

    const seeded = createDemoState()
    await adapter.saveState(seeded)
    saveAtlasState(seeded)
    return {
      state: seeded,
      backendKind: adapter.kind,
      backendLabel: adapter.label,
      migratedFromLegacy: false,
    }
  } catch (err) {
    console.warn(`Primary storage (${adapter.label}) fallback to IndexedDB/LocalStorage:`, err)
    if (adapter.kind !== 'indexeddb' && typeof indexedDB !== 'undefined') {
      try {
        const idb = createIndexedDbAdapter()
        cachedAdapter = idb
        const stored = await idb.loadState()
        const resolved = stored ? normalizeAtlasState(stored) : loadAtlasState()
        await idb.saveState(resolved)
        return {
          state: resolved,
          backendKind: idb.kind,
          backendLabel: idb.label,
          migratedFromLegacy: false,
        }
      } catch {
        // Fall through to localStorage
      }
    }
    const fallback = createLocalStorageAdapter()
    cachedAdapter = fallback
    return {
      state: loadAtlasState(),
      backendKind: fallback.kind,
      backendLabel: fallback.label,
      migratedFromLegacy: false,
    }
  }
}

export async function persistAtlasState(state: AtlasState): Promise<void> {
  saveAtlasState(state)
  const adapter = getActiveStorageAdapter()
  try {
    await adapter.saveState(state)
  } catch (err) {
    console.error(`Failed to persist state to ${adapter.label}:`, err)
  }
}

export function summarizeAtlasState(state: AtlasState): BackupSummary {
  return {
    subjects: state.subjects.filter((s) => !s.deletedAt).length,
    habits: state.habits.filter((h) => !h.deletedAt).length,
    goals: state.goals.length,
    studySessions: state.studySessions.length,
    journalEntries: state.journalEntries.length,
  }
}

export async function saveBackupSnapshot(
  state: AtlasState,
  reason: BackupSnapshot['reason'],
  label: string,
): Promise<BackupSnapshot> {
  const snapshot: BackupSnapshot = {
    id: `bak-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    reason,
    label,
    summary: summarizeAtlasState(state),
    data: state,
  }
  const adapter = getActiveStorageAdapter()
  try {
    await adapter.saveBackup(snapshot)
    // Trim old automatic snapshots beyond 8 entries
    const all = await adapter.listBackups()
    for (const stale of all.slice(8)) {
      await adapter.deleteBackup(stale.id)
    }
  } catch (err) {
    console.error('Failed to save backup snapshot:', err)
  }
  return snapshot
}

export async function listBackupSnapshots(): Promise<BackupSnapshot[]> {
  const adapter = getActiveStorageAdapter()
  try {
    return await adapter.listBackups()
  } catch {
    return []
  }
}

export async function deleteBackupSnapshot(id: string): Promise<void> {
  const adapter = getActiveStorageAdapter()
  try {
    await adapter.deleteBackup(id)
  } catch (err) {
    console.error('Failed to delete backup snapshot:', err)
  }
}

export function exportAtlasJson(state: AtlasState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      application: 'ATLAS',
      schemaVersion: 1,
      data: state,
    },
    null,
    2,
  )
}

export function exportStudySessionsCsv(state: AtlasState): string {
  const subjectMap = new Map(state.subjects.map((s) => [s.id, s.name]))
  const header = ['Date', 'Subject', 'Duration (min)', 'Source', 'Notes']
  const rows = state.studySessions.map((s) => [
    s.date,
    `"${(subjectMap.get(s.subjectId) ?? 'Unknown').replaceAll('"', '""')}"`,
    String(s.durationMinutes),
    s.source,
    `"${(s.notes || '').replaceAll('"', '""')}"`,
  ])
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
}

export interface ParsedBackupResult {
  state: AtlasState
  exportedAt?: string
  summary: BackupSummary
}

export function parseImportedBackup(rawJson: string): ParsedBackupResult | null {
  try {
    const parsed = JSON.parse(rawJson) as {
      application?: string
      exportedAt?: string
      data?: Partial<AtlasState>
    } & Partial<AtlasState>

    const candidate = parsed && 'data' in parsed && parsed.data ? parsed.data : parsed
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !Array.isArray(candidate.subjects) ||
      !Array.isArray(candidate.habits) ||
      !Array.isArray(candidate.goals)
    ) {
      return null
    }

    const normalized = normalizeAtlasState({
      ...candidate,
      meta: {
        mode: candidate.meta?.mode ?? 'user',
        lastUpdatedAt: new Date().toISOString(),
        version: 1,
      },
    })

    return {
      state: normalized,
      exportedAt: parsed.exportedAt,
      summary: summarizeAtlasState(normalized),
    }
  } catch {
    return null
  }
}

export async function syncWithBackend(
  apiBaseUrl: string,
  state: AtlasState,
): Promise<{ ok: boolean; message: string }> {
  if (!apiBaseUrl) {
    return { ok: false, message: 'No backend URL configured.' }
  }
  try {
    const res = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    })
    if (!res.ok) {
      return { ok: false, message: `Server returned HTTP ${res.status}` }
    }
    return { ok: true, message: 'Synced with ATLAS backend.' }
  } catch {
    return {
      ok: false,
      message: 'Local-first mode active. All data stays safely stored on this device.',
    }
  }
}
