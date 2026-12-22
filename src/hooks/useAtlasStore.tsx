import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createDemoState, createEmptyState } from '@/data/demoData'
import type { BackupSnapshot, StorageBackendKind } from '@/services/storage/types'
import {
  deleteBackupSnapshot,
  hydrateAtlasState,
  listBackupSnapshots,
  loadAtlasState,
  persistAtlasState,
  saveBackupSnapshot,
} from '@/services/storageService'
import type {
  AtlasState,
  CalendarEvent,
  DashboardWidgetId,
  FocusSessionRecord,
  Goal,
  Habit,
  JournalEntry,
  Milestone,
  SleepLog,
  StudySession,
  Subject,
  Topic,
  UserSettings,
} from '@/types/atlas'
import { getTodayKey } from '@/utils/dateUtils'

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export interface AtlasStoreContextValue {
  state: AtlasState
  isHydrated: boolean
  storageKind: StorageBackendKind
  storageBackendLabel: string
  backups: BackupSnapshot[]
  // Theme & Settings
  toggleTheme: () => void
  updateSettings: (updater: (prev: UserSettings) => UserSettings) => void
  toggleWidgetVisibility: (widgetId: DashboardWidgetId) => void
  // Subjects & Topics
  addSubject: (input: Omit<Subject, 'id' | 'archived' | 'createdAt'>) => Subject
  updateSubject: (id: string, patch: Partial<Subject>) => void
  archiveSubject: (id: string, archived?: boolean) => void
  softDeleteSubject: (id: string) => void
  addTopic: (input: Omit<Topic, 'id' | 'createdAt'>) => Topic
  updateTopic: (id: string, patch: Partial<Topic>) => void
  toggleTopicCompleted: (id: string) => void
  deleteTopic: (id: string) => void
  addStudySession: (input: Omit<StudySession, 'id' | 'timestamp'>) => StudySession
  deleteStudySession: (id: string) => void
  // Habits & Logs
  addHabit: (input: Omit<Habit, 'id' | 'archived' | 'createdAt'>) => Habit
  updateHabit: (id: string, patch: Partial<Habit>) => void
  archiveHabit: (id: string, archived?: boolean) => void
  softDeleteHabit: (id: string) => void
  toggleHabitForDate: (habitId: string, dateKey?: string) => void
  // Goals & Milestones
  addGoal: (input: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => Goal
  updateGoal: (id: string, patch: Partial<Goal>) => void
  deleteGoal: (id: string) => void
  addMilestone: (goalId: string, title: string) => void
  toggleMilestone: (goalId: string, milestoneId: string) => void
  deleteMilestone: (goalId: string, milestoneId: string) => void
  // Sleep
  upsertSleepLog: (input: Omit<SleepLog, 'id'>) => void
  // Journal
  addJournalEntry: (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => JournalEntry
  updateJournalEntry: (id: string, patch: Partial<JournalEntry>) => void
  deleteJournalEntry: (id: string) => void
  // Calendar
  addCalendarEvent: (input: Omit<CalendarEvent, 'id'>) => CalendarEvent
  deleteCalendarEvent: (id: string) => void
  // Focus Timer
  recordFocusSession: (input: Omit<FocusSessionRecord, 'id' | 'completedAt'>, autoRecordStudy: boolean) => void
  // Categories
  addCustomCategory: (domain: 'learning' | 'habits' | 'goals', category: string) => void
  // Data Mode & Backup
  loadDemoDataset: () => void
  clearAllToFresh: () => Promise<void>
  replaceState: (nextState: AtlasState) => Promise<void>
  createManualBackup: (label?: string) => Promise<void>
  restoreFromSnapshot: (snapshotId: string) => Promise<boolean>
  removeBackupSnapshot: (snapshotId: string) => Promise<void>
}

const AtlasStoreContext = createContext<AtlasStoreContextValue | null>(null)

export function AtlasStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AtlasState>(() => loadAtlasState())
  const [isHydrated, setIsHydrated] = useState(false)
  const [storageKind, setStorageKind] = useState<StorageBackendKind>('indexeddb')
  const [storageBackendLabel, setStorageBackendLabel] = useState('Initializing local database...')
  const [backups, setBackups] = useState<BackupSnapshot[]>([])
  const hydratedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    hydrateAtlasState().then(async (result) => {
      if (cancelled) return
      hydratedRef.current = true
      setState(result.state)
      setStorageKind(result.backendKind)
      setStorageBackendLabel(result.backendLabel)
      setIsHydrated(true)
      const list = await listBackupSnapshots()
      if (!cancelled) setBackups(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hydratedRef.current) return
    void persistAtlasState(state)
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    if (state.settings.theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [state.settings.theme])

  const mutate = (updater: (prev: AtlasState) => AtlasState) => {
    setState((prev) => {
      const next = updater(prev)
      return {
        ...next,
        meta: {
          ...next.meta,
          lastUpdatedAt: new Date().toISOString(),
        },
      }
    })
  }

  const toggleTheme = () => {
    mutate((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }))
  }

  const updateSettings = (updater: (prev: UserSettings) => UserSettings) => {
    mutate((prev) => ({
      ...prev,
      settings: updater(prev.settings),
    }))
  }

  const toggleWidgetVisibility = (widgetId: DashboardWidgetId) => {
    mutate((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        widgets: {
          ...prev.settings.widgets,
          [widgetId]: {
            ...prev.settings.widgets[widgetId],
            visible: !prev.settings.widgets[widgetId].visible,
          },
        },
      },
    }))
  }

  const addCustomCategory = (domain: 'learning' | 'habits' | 'goals', category: string) => {
    const trimmed = category.trim()
    if (!trimmed) return
    mutate((prev) => {
      const existing = prev.customCategories[domain]
      if (existing.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return prev
      return {
        ...prev,
        customCategories: {
          ...prev.customCategories,
          [domain]: [...existing, trimmed],
        },
      }
    })
  }

  const addSubject = (input: Omit<Subject, 'id' | 'archived' | 'createdAt'>): Subject => {
    const created: Subject = {
      ...input,
      id: uid('subj'),
      archived: false,
      createdAt: new Date().toISOString(),
    }
    mutate((prev) => {
      const cats = prev.customCategories.learning.includes(input.category)
        ? prev.customCategories.learning
        : [...prev.customCategories.learning, input.category]
      return {
        ...prev,
        meta: { ...prev.meta, mode: 'user' },
        subjects: [created, ...prev.subjects],
        customCategories: { ...prev.customCategories, learning: cats },
      }
    })
    return created
  }

  const updateSubject = (id: string, patch: Partial<Subject>) => {
    mutate((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  const archiveSubject = (id: string, archived = true) => {
    mutate((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, archived } : s)),
    }))
  }

  const softDeleteSubject = (id: string) => {
    // Soft deletion keeps historical study session analytics accurate
    mutate((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === id ? { ...s, deletedAt: new Date().toISOString(), archived: true } : s,
      ),
    }))
  }

  const addTopic = (input: Omit<Topic, 'id' | 'createdAt'>): Topic => {
    const created: Topic = {
      ...input,
      id: uid('top'),
      createdAt: new Date().toISOString(),
    }
    mutate((prev) => ({
      ...prev,
      topics: [...prev.topics, created],
    }))
    return created
  }

  const updateTopic = (id: string, patch: Partial<Topic>) => {
    mutate((prev) => ({
      ...prev,
      topics: prev.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }))
  }

  const toggleTopicCompleted = (id: string) => {
    mutate((prev) => ({
      ...prev,
      topics: prev.topics.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t,
      ),
    }))
  }

  const deleteTopic = (id: string) => {
    mutate((prev) => ({
      ...prev,
      topics: prev.topics.filter((t) => t.id !== id),
    }))
  }

  const addStudySession = (input: Omit<StudySession, 'id' | 'timestamp'>): StudySession => {
    const created: StudySession = {
      ...input,
      id: uid('ss'),
      timestamp: new Date().toISOString(),
    }
    mutate((prev) => ({
      ...prev,
      meta: { ...prev.meta, mode: 'user' },
      studySessions: [created, ...prev.studySessions],
    }))
    return created
  }

  const deleteStudySession = (id: string) => {
    mutate((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== id),
    }))
  }

  const addHabit = (input: Omit<Habit, 'id' | 'archived' | 'createdAt'>): Habit => {
    const created: Habit = {
      ...input,
      id: uid('hab'),
      archived: false,
      createdAt: new Date().toISOString(),
    }
    mutate((prev) => {
      const cats = prev.customCategories.habits.includes(input.category)
        ? prev.customCategories.habits
        : [...prev.customCategories.habits, input.category]
      return {
        ...prev,
        meta: { ...prev.meta, mode: 'user' },
        habits: [created, ...prev.habits],
        customCategories: { ...prev.customCategories, habits: cats },
      }
    })
    return created
  }

  const updateHabit = (id: string, patch: Partial<Habit>) => {
    mutate((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }))
  }

  const archiveHabit = (id: string, archived = true) => {
    mutate((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, archived } : h)),
    }))
  }

  const softDeleteHabit = (id: string) => {
    // Soft deletion keeps historical habit completion records intact
    mutate((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === id ? { ...h, deletedAt: new Date().toISOString(), archived: true } : h,
      ),
    }))
  }

  const toggleHabitForDate = (habitId: string, dateKey: string = getTodayKey()) => {
    mutate((prev) => {
      const existing = prev.habitLogs.find((l) => l.habitId === habitId && l.date === dateKey)
      if (existing) {
        return {
          ...prev,
          habitLogs: prev.habitLogs.filter((l) => l.id !== existing.id),
        }
      }
      return {
        ...prev,
        habitLogs: [
          {
            id: uid('hl'),
            habitId,
            date: dateKey,
            completed: true,
            count: 1,
            completedAt: new Date().toISOString(),
          },
          ...prev.habitLogs,
        ],
      }
    })
  }

  const recomputeGoalProgress = (goal: Goal): Goal => {
    if (!goal.autoProgress || goal.milestones.length === 0) return goal
    const done = goal.milestones.filter((m) => m.completed).length
    const progress = Math.round((done / goal.milestones.length) * 100)
    return {
      ...goal,
      progress,
      status: progress >= 100 ? 'completed' : goal.status === 'archived' ? 'archived' : 'active',
    }
  }

  const addGoal = (input: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Goal => {
    const now = new Date().toISOString()
    const created = recomputeGoalProgress({
      ...input,
      id: uid('goal'),
      createdAt: now,
      updatedAt: now,
    })
    mutate((prev) => {
      const cats = prev.customCategories.goals.includes(input.category)
        ? prev.customCategories.goals
        : [...prev.customCategories.goals, input.category]
      return {
        ...prev,
        meta: { ...prev.meta, mode: 'user' },
        goals: [created, ...prev.goals],
        customCategories: { ...prev.customCategories, goals: cats },
      }
    })
    return created
  }

  const updateGoal = (id: string, patch: Partial<Goal>) => {
    mutate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== id) return g
        const updated = recomputeGoalProgress({
          ...g,
          ...patch,
          updatedAt: new Date().toISOString(),
        })
        return updated
      }),
    }))
  }

  const deleteGoal = (id: string) => {
    mutate((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }))
  }

  const addMilestone = (goalId: string, title: string) => {
    const trimmed = title.trim()
    if (!trimmed) return
    const ms: Milestone = { id: uid('ms'), title: trimmed, completed: false }
    mutate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? recomputeGoalProgress({
              ...g,
              milestones: [...g.milestones, ms],
              updatedAt: new Date().toISOString(),
            })
          : g,
      ),
    }))
  }

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    mutate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g
        const milestones = g.milestones.map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                completed: !m.completed,
                completedAt: !m.completed ? new Date().toISOString() : undefined,
              }
            : m,
        )
        return recomputeGoalProgress({
          ...g,
          milestones,
          updatedAt: new Date().toISOString(),
        })
      }),
    }))
  }

  const deleteMilestone = (goalId: string, milestoneId: string) => {
    mutate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? recomputeGoalProgress({
              ...g,
              milestones: g.milestones.filter((m) => m.id !== milestoneId),
              updatedAt: new Date().toISOString(),
            })
          : g,
      ),
    }))
  }

  const upsertSleepLog = (input: Omit<SleepLog, 'id'>) => {
    mutate((prev) => {
      const existing = prev.sleepLogs.find((l) => l.date === input.date)
      if (existing) {
        return {
          ...prev,
          sleepLogs: prev.sleepLogs.map((l) =>
            l.id === existing.id ? { ...l, ...input } : l,
          ),
        }
      }
      return {
        ...prev,
        sleepLogs: [{ ...input, id: uid('slp') }, ...prev.sleepLogs],
      }
    })
  }

  const addJournalEntry = (
    input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>,
  ): JournalEntry => {
    const now = new Date().toISOString()
    const created: JournalEntry = {
      ...input,
      id: uid('jrn'),
      createdAt: now,
      updatedAt: now,
    }
    mutate((prev) => ({
      ...prev,
      meta: { ...prev.meta, mode: 'user' },
      journalEntries: [created, ...prev.journalEntries],
    }))
    return created
  }

  const updateJournalEntry = (id: string, patch: Partial<JournalEntry>) => {
    mutate((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((e) =>
        e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e,
      ),
    }))
  }

  const deleteJournalEntry = (id: string) => {
    mutate((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== id),
    }))
  }

  const addCalendarEvent = (input: Omit<CalendarEvent, 'id'>): CalendarEvent => {
    const created: CalendarEvent = { ...input, id: uid('evt') }
    mutate((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, created],
    }))
    return created
  }

  const deleteCalendarEvent = (id: string) => {
    mutate((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }))
  }

  const recordFocusSession = (
    input: Omit<FocusSessionRecord, 'id' | 'completedAt'>,
    autoRecordStudy: boolean,
  ) => {
    const completedAt = new Date().toISOString()
    const focusRecord: FocusSessionRecord = {
      ...input,
      id: uid('fs'),
      completedAt,
    }
    mutate((prev) => {
      const nextFocus = [focusRecord, ...prev.focusSessions]
      let nextStudy = prev.studySessions
      if (
        autoRecordStudy &&
        (input.mode === 'focus' || input.mode === 'custom') &&
        input.subjectId &&
        input.durationMinutes > 0
      ) {
        nextStudy = [
          {
            id: uid('ss'),
            subjectId: input.subjectId,
            topicId: input.topicId,
            durationMinutes: input.durationMinutes,
            date: input.date,
            timestamp: completedAt,
            notes: input.notes || 'Completed focus timer session',
            source: 'timer',
          },
          ...prev.studySessions,
        ]
      }
      return {
        ...prev,
        focusSessions: nextFocus,
        studySessions: nextStudy,
      }
    })
  }

  const refreshBackups = async () => {
    const list = await listBackupSnapshots()
    setBackups(list)
  }

  const loadDemoDataset = () => {
    setState((prev) => {
      const demo = createDemoState()
      demo.settings.theme = prev.settings.theme
      return demo
    })
  }

  const clearAllToFresh = async () => {
    await saveBackupSnapshot(state, 'auto-before-clear', 'Before clearing workspace')
    await refreshBackups()
    setState((prev) => createEmptyState(prev.settings.theme))
  }

  const replaceState = async (nextState: AtlasState) => {
    await saveBackupSnapshot(state, 'auto-before-restore', 'Before restoring backup')
    await refreshBackups()
    setState(nextState)
  }

  const createManualBackup = async (label?: string) => {
    const stamp = new Date().toLocaleString()
    await saveBackupSnapshot(state, 'manual', label?.trim() || `Manual snapshot (${stamp})`)
    await refreshBackups()
  }

  const restoreFromSnapshot = async (snapshotId: string): Promise<boolean> => {
    const target = backups.find((b) => b.id === snapshotId)
    if (!target) return false
    await saveBackupSnapshot(state, 'auto-before-restore', 'Before restoring snapshot')
    setState(target.data)
    await refreshBackups()
    return true
  }

  const removeBackupSnapshot = async (snapshotId: string) => {
    await deleteBackupSnapshot(snapshotId)
    await refreshBackups()
  }

  return (
    <AtlasStoreContext.Provider
      value={{
        state,
        isHydrated,
        storageKind,
        storageBackendLabel,
        backups,
        toggleTheme,
        updateSettings,
        toggleWidgetVisibility,
        addSubject,
        updateSubject,
        archiveSubject,
        softDeleteSubject,
        addTopic,
        updateTopic,
        toggleTopicCompleted,
        deleteTopic,
        addStudySession,
        deleteStudySession,
        addHabit,
        updateHabit,
        archiveHabit,
        softDeleteHabit,
        toggleHabitForDate,
        addGoal,
        updateGoal,
        deleteGoal,
        addMilestone,
        toggleMilestone,
        deleteMilestone,
        upsertSleepLog,
        addJournalEntry,
        updateJournalEntry,
        deleteJournalEntry,
        addCalendarEvent,
        deleteCalendarEvent,
        recordFocusSession,
        addCustomCategory,
        loadDemoDataset,
        clearAllToFresh,
        replaceState,
        createManualBackup,
        restoreFromSnapshot,
        removeBackupSnapshot,
      }}
    >
      {children}
    </AtlasStoreContext.Provider>
  )
}

export function useAtlasStore(): AtlasStoreContextValue {
  const ctx = useContext(AtlasStoreContext)
  if (!ctx) {
    throw new Error('useAtlasStore must be used inside AtlasStoreProvider')
  }
  return ctx
}
