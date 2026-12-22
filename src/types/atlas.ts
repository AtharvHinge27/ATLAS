export type NavSection =
  | 'overview'
  | 'learning'
  | 'habits'
  | 'goals'
  | 'analytics'
  | 'calendar'
  | 'journal'
  | 'timer'
  | 'settings'

export type ThemeMode = 'dark' | 'light'

export type AccentColorKey =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'cyan'
  | 'indigo'
  | 'teal'
  | 'orange'
  | 'slate'

export type IconKey =
  | 'code'
  | 'cpu'
  | 'book'
  | 'sigma'
  | 'database'
  | 'globe'
  | 'brain'
  | 'terminal'
  | 'layers'
  | 'dumbbell'
  | 'droplets'
  | 'moon'
  | 'flame'
  | 'heart'
  | 'sparkles'
  | 'compass'
  | 'target'
  | 'pen'
  | 'music'
  | 'coffee'

export interface Subject {
  id: string
  name: string
  description: string
  category: string
  color: AccentColorKey
  icon: IconKey
  dailyTargetMinutes: number
  startDate: string // YYYY-MM-DD
  archived: boolean
  deletedAt?: string
  createdAt: string
}

export interface Topic {
  id: string
  subjectId: string
  title: string
  notes: string
  completed: boolean
  completedAt?: string
  estimatedMinutes?: number
  createdAt: string
}

export interface StudySession {
  id: string
  subjectId: string
  topicId?: string
  durationMinutes: number
  date: string // YYYY-MM-DD
  timestamp: string // ISO string
  notes: string
  source: 'manual' | 'timer'
}

export type HabitFrequency = 'daily' | 'weekly'

export interface Habit {
  id: string
  name: string
  description: string
  category: string
  icon: IconKey
  color: AccentColorKey
  frequency: HabitFrequency
  targetCount: number // per day (daily) or per week (weekly)
  archived: boolean
  deletedAt?: string
  createdAt: string
}

export interface HabitLog {
  id: string
  habitId: string
  date: string // YYYY-MM-DD
  completed: boolean
  count: number
  completedAt: string
}

export type GoalPriority = 'low' | 'medium' | 'high' | 'critical'
export type GoalStatus = 'active' | 'completed' | 'archived'

export interface Milestone {
  id: string
  title: string
  completed: boolean
  completedAt?: string
}

export interface Goal {
  id: string
  title: string
  description: string
  category: string
  startDate: string // YYYY-MM-DD
  deadline: string // YYYY-MM-DD
  priority: GoalPriority
  progress: number // 0 - 100
  autoProgress: boolean
  status: GoalStatus
  milestones: Milestone[]
  createdAt: string
  updatedAt: string
}

export interface SleepLog {
  id: string
  date: string // YYYY-MM-DD
  hours: number
  quality: 1 | 2 | 3 | 4 | 5
  notes?: string
}

export type JournalMood =
  | 'energized'
  | 'focused'
  | 'calm'
  | 'neutral'
  | 'tired'
  | 'stressed'

export interface JournalEntry {
  id: string
  date: string // YYYY-MM-DD
  title: string
  content: string
  tags: string[]
  mood?: JournalMood
  createdAt: string
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  date: string // YYYY-MM-DD
  startTime?: string // HH:mm
  endTime?: string // HH:mm
  category: string
  description?: string
  color: AccentColorKey
}

export type TimerMode = 'focus' | 'short_break' | 'long_break' | 'custom'

export interface FocusSessionRecord {
  id: string
  mode: TimerMode
  durationMinutes: number
  subjectId?: string
  topicId?: string
  date: string // YYYY-MM-DD
  completedAt: string
  notes?: string
}

export type DashboardWidgetId =
  | 'welcome'
  | 'stats'
  | 'productivityChart'
  | 'learningDistribution'
  | 'todayHabits'
  | 'activeGoals'
  | 'recentActivity'

export interface WidgetPreference {
  visible: boolean
  label: string
  description: string
}

export interface UserSettings {
  theme: ThemeMode
  profile: {
    name: string
    tagline: string
    dailyStudyTargetMinutes: number
    sleepTargetHours: number
  }
  widgets: Record<DashboardWidgetId, WidgetPreference>
  pomodoro: {
    focusMinutes: number
    shortBreakMinutes: number
    longBreakMinutes: number
    autoRecordSession: boolean
    soundEnabled: boolean
  }
  weekStartsOn: 0 | 1
  apiBaseUrl: string
}

export interface AtlasDataMeta {
  mode: 'demo' | 'user'
  seededAt?: string
  lastUpdatedAt: string
  version: number
}

export interface AtlasState {
  meta: AtlasDataMeta
  settings: UserSettings
  subjects: Subject[]
  topics: Topic[]
  studySessions: StudySession[]
  habits: Habit[]
  habitLogs: HabitLog[]
  goals: Goal[]
  sleepLogs: SleepLog[]
  journalEntries: JournalEntry[]
  calendarEvents: CalendarEvent[]
  focusSessions: FocusSessionRecord[]
  customCategories: {
    learning: string[]
    habits: string[]
    goals: string[]
  }
}

export interface ActivityFeedItem {
  id: string
  type: 'study' | 'habit' | 'goal' | 'journal' | 'sleep'
  title: string
  subtitle: string
  timestamp: string
  color?: AccentColorKey
}
