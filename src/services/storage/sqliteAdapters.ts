import type { AtlasState } from '@/types/atlas'
import type { BackupSnapshot, BackupSummary, StorageAdapter } from './types'

const WORKSPACE_ID = 'primary'

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS atlas_workspace (
    id TEXT PRIMARY KEY,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS atlas_backups (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    reason TEXT NOT NULL,
    label TEXT NOT NULL,
    summary TEXT NOT NULL,
    payload TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    daily_target_minutes INTEGER NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS study_sessions (
    id TEXT PRIMARY KEY,
    subject_id TEXT NOT NULL,
    topic_id TEXT,
    duration_minutes INTEGER NOT NULL,
    date TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    source TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS habits (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    frequency TEXT NOT NULL,
    target_count INTEGER NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS habit_logs (
    id TEXT PRIMARY KEY,
    habit_id TEXT NOT NULL,
    date TEXT NOT NULL,
    completed INTEGER NOT NULL,
    completed_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    deadline TEXT NOT NULL,
    priority TEXT NOT NULL,
    progress INTEGER NOT NULL,
    status TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    title TEXT NOT NULL,
    mood TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY,
    mode TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    subject_id TEXT,
    date TEXT NOT NULL,
    completed_at TEXT NOT NULL
  )`,
]

export function createTauriSqliteAdapter(): StorageAdapter {
  let dbPromise: Promise<{
    execute: (query: string, bindValues?: unknown[]) => Promise<unknown>
    select: <T>(query: string, bindValues?: unknown[]) => Promise<T>
  }> | null = null

  const getDb = async () => {
    if (!dbPromise) {
      dbPromise = (async () => {
        const mod = await import('@tauri-apps/plugin-sql')
        const Database = mod.default
        const db = await Database.load('sqlite:atlas.db')
        for (const stmt of SCHEMA_STATEMENTS) {
          await db.execute(stmt)
        }
        return db
      })()
    }
    return dbPromise
  }

  return {
    kind: 'tauri-sqlite',
    label: 'SQLite (Desktop App)',

    async loadState(): Promise<AtlasState | null> {
      const db = await getDb()
      const rows = await db.select<{ payload: string }[]>(
        'SELECT payload FROM atlas_workspace WHERE id = $1 LIMIT 1',
        [WORKSPACE_ID],
      )
      if (!rows || rows.length === 0) return null
      return JSON.parse(rows[0].payload) as AtlasState
    },

    async saveState(state: AtlasState): Promise<void> {
      const db = await getDb()
      const now = new Date().toISOString()
      const payload = JSON.stringify(state)

      await db.execute(
        `INSERT INTO atlas_workspace (id, payload, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
        [WORKSPACE_ID, payload, now],
      )

      // Keep normalized SQLite analytics tables synchronized
      await db.execute('DELETE FROM subjects')
      for (const s of state.subjects) {
        await db.execute(
          'INSERT INTO subjects (id, name, category, daily_target_minutes, archived, deleted_at) VALUES ($1, $2, $3, $4, $5, $6)',
          [s.id, s.name, s.category, s.dailyTargetMinutes, s.archived ? 1 : 0, s.deletedAt ?? null],
        )
      }

      await db.execute('DELETE FROM study_sessions')
      for (const ss of state.studySessions) {
        await db.execute(
          'INSERT INTO study_sessions (id, subject_id, topic_id, duration_minutes, date, timestamp, source) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [ss.id, ss.subjectId, ss.topicId ?? null, ss.durationMinutes, ss.date, ss.timestamp, ss.source],
        )
      }

      await db.execute('DELETE FROM habits')
      for (const h of state.habits) {
        await db.execute(
          'INSERT INTO habits (id, name, category, frequency, target_count, archived, deleted_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [h.id, h.name, h.category, h.frequency, h.targetCount, h.archived ? 1 : 0, h.deletedAt ?? null],
        )
      }

      await db.execute('DELETE FROM habit_logs')
      for (const hl of state.habitLogs) {
        await db.execute(
          'INSERT INTO habit_logs (id, habit_id, date, completed, completed_at) VALUES ($1, $2, $3, $4, $5)',
          [hl.id, hl.habitId, hl.date, hl.completed ? 1 : 0, hl.completedAt],
        )
      }

      await db.execute('DELETE FROM goals')
      for (const g of state.goals) {
        await db.execute(
          'INSERT INTO goals (id, title, category, deadline, priority, progress, status) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [g.id, g.title, g.category, g.deadline, g.priority, g.progress, g.status],
        )
      }

      await db.execute('DELETE FROM journal_entries')
      for (const j of state.journalEntries) {
        await db.execute(
          'INSERT INTO journal_entries (id, date, title, mood, updated_at) VALUES ($1, $2, $3, $4, $5)',
          [j.id, j.date, j.title, j.mood ?? null, j.updatedAt],
        )
      }

      await db.execute('DELETE FROM focus_sessions')
      for (const fs of state.focusSessions) {
        await db.execute(
          'INSERT INTO focus_sessions (id, mode, duration_minutes, subject_id, date, completed_at) VALUES ($1, $2, $3, $4, $5, $6)',
          [fs.id, fs.mode, fs.durationMinutes, fs.subjectId ?? null, fs.date, fs.completedAt],
        )
      }
    },

    async listBackups(): Promise<BackupSnapshot[]> {
      const db = await getDb()
      const rows = await db.select<
        { id: string; created_at: string; reason: string; label: string; summary: string; payload: string }[]
      >('SELECT id, created_at, reason, label, summary, payload FROM atlas_backups ORDER BY created_at DESC')
      return rows.map((r) => ({
        id: r.id,
        createdAt: r.created_at,
        reason: r.reason as BackupSnapshot['reason'],
        label: r.label,
        summary: JSON.parse(r.summary) as BackupSummary,
        data: JSON.parse(r.payload) as AtlasState,
      }))
    },

    async saveBackup(snapshot: BackupSnapshot): Promise<void> {
      const db = await getDb()
      await db.execute(
        `INSERT INTO atlas_backups (id, created_at, reason, label, summary, payload)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`,
        [
          snapshot.id,
          snapshot.createdAt,
          snapshot.reason,
          snapshot.label,
          JSON.stringify(snapshot.summary),
          JSON.stringify(snapshot.data),
        ],
      )
    },

    async deleteBackup(id: string): Promise<void> {
      const db = await getDb()
      await db.execute('DELETE FROM atlas_backups WHERE id = $1', [id])
    },
  }
}

export function createCapacitorSqliteAdapter(): StorageAdapter {
  let connPromise: Promise<{
    execute: (statements: string) => Promise<unknown>
    run: (statement: string, values?: unknown[]) => Promise<unknown>
    query: (statement: string, values?: unknown[]) => Promise<{ values?: Record<string, unknown>[] }>
  }> | null = null

  const getDb = async () => {
    if (!connPromise) {
      connPromise = (async () => {
        const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite')
        const sqlite = new SQLiteConnection(CapacitorSQLite)
        const retCC = (await sqlite.checkConnectionsConsistency()).result
        const isConn = (await sqlite.isConnection('atlas_local_db', false)).result
        const db =
          retCC && isConn
            ? await sqlite.retrieveConnection('atlas_local_db', false)
            : await sqlite.createConnection('atlas_local_db', false, 'no-encryption', 1, false)
        await db.open()
        await db.execute(
          `CREATE TABLE IF NOT EXISTS atlas_workspace (
            id TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS atlas_backups (
            id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            reason TEXT NOT NULL,
            label TEXT NOT NULL,
            summary TEXT NOT NULL,
            payload TEXT NOT NULL
          );`,
        )
        return db
      })()
    }
    return connPromise
  }

  return {
    kind: 'capacitor-sqlite',
    label: 'SQLite (Android App)',

    async loadState(): Promise<AtlasState | null> {
      const db = await getDb()
      const res = await db.query('SELECT payload FROM atlas_workspace WHERE id = ? LIMIT 1', [
        WORKSPACE_ID,
      ])
      const row = res.values?.[0]
      if (!row || typeof row.payload !== 'string') return null
      return JSON.parse(row.payload) as AtlasState
    },

    async saveState(state: AtlasState): Promise<void> {
      const db = await getDb()
      await db.run(
        `INSERT INTO atlas_workspace (id, payload, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
        [WORKSPACE_ID, JSON.stringify(state), new Date().toISOString()],
      )
    },

    async listBackups(): Promise<BackupSnapshot[]> {
      const db = await getDb()
      const res = await db.query(
        'SELECT id, created_at, reason, label, summary, payload FROM atlas_backups ORDER BY created_at DESC',
      )
      return (res.values ?? []).map((r) => ({
        id: String(r.id),
        createdAt: String(r.created_at),
        reason: String(r.reason) as BackupSnapshot['reason'],
        label: String(r.label),
        summary: JSON.parse(String(r.summary)) as BackupSummary,
        data: JSON.parse(String(r.payload)) as AtlasState,
      }))
    },

    async saveBackup(snapshot: BackupSnapshot): Promise<void> {
      const db = await getDb()
      await db.run(
        `INSERT INTO atlas_backups (id, created_at, reason, label, summary, payload)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`,
        [
          snapshot.id,
          snapshot.createdAt,
          snapshot.reason,
          snapshot.label,
          JSON.stringify(snapshot.summary),
          JSON.stringify(snapshot.data),
        ],
      )
    },

    async deleteBackup(id: string): Promise<void> {
      const db = await getDb()
      await db.run('DELETE FROM atlas_backups WHERE id = ?', [id])
    },
  }
}
