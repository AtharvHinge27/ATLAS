import type {
  ActivityFeedItem,
  AtlasState,
  Goal,
  Habit,
  HabitLog,
  StudySession,
  Subject,
} from '@/types/atlas'
import { getColorSwatch } from '@/utils/colorPalette'
import {
  addDays,
  formatMinutesToHours,
  formatShortDate,
  formatWeekdayShort,
  getLastNDays,
  getTodayKey,
  getWeekStartKey,
} from '@/utils/dateUtils'

export function calculateHabitStreak(habit: Habit, logs: HabitLog[], todayKey: string = getTodayKey()): number {
  const habitLogs = logs.filter((l) => l.habitId === habit.id && l.completed)
  if (habitLogs.length === 0) return 0

  if (habit.frequency === 'daily') {
    const completedDates = new Set(habitLogs.map((l) => l.date))
    let streak = 0
    let cursor = completedDates.has(todayKey) ? todayKey : addDays(todayKey, -1)
    while (completedDates.has(cursor)) {
      streak += 1
      cursor = addDays(cursor, -1)
    }
    return streak
  }

  // Weekly habit: count consecutive weeks meeting targetCount
  const weekCounts = new Map<string, number>()
  for (const log of habitLogs) {
    const weekKey = getWeekStartKey(log.date, 1)
    weekCounts.set(weekKey, (weekCounts.get(weekKey) ?? 0) + (log.count || 1))
  }

  const currentWeek = getWeekStartKey(todayKey, 1)
  const prevWeek = addDays(currentWeek, -7)
  let streak = 0
  let cursor =
    (weekCounts.get(currentWeek) ?? 0) >= habit.targetCount ? currentWeek : prevWeek

  while ((weekCounts.get(cursor) ?? 0) >= habit.targetCount) {
    streak += 1
    cursor = addDays(cursor, -7)
  }
  return streak
}

export function calculateOverallStreak(state: AtlasState, todayKey: string = getTodayKey()): number {
  const activeDates = new Set<string>()
  for (const s of state.studySessions) {
    if (s.durationMinutes > 0) activeDates.add(s.date)
  }
  for (const l of state.habitLogs) {
    if (l.completed) activeDates.add(l.date)
  }
  let streak = 0
  let cursor = activeDates.has(todayKey) ? todayKey : addDays(todayKey, -1)
  while (activeDates.has(cursor)) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function getTodayHabitStats(habits: Habit[], logs: HabitLog[], todayKey: string = getTodayKey()) {
  const activeHabits = habits.filter((h) => !h.archived && !h.deletedAt)
  const todayLogs = logs.filter((l) => l.date === todayKey && l.completed)
  const completedIds = new Set(todayLogs.map((l) => l.habitId))

  const completedCount = activeHabits.filter((h) => completedIds.has(h.id)).length
  const totalCount = activeHabits.length
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100)

  return { completedCount, totalCount, percentage, completedIds }
}

export function getSubjectStats(subject: Subject, state: AtlasState, todayKey: string = getTodayKey()) {
  const subjectTopics = state.topics.filter((t) => t.subjectId === subject.id)
  const completedTopics = subjectTopics.filter((t) => t.completed).length
  const totalTopics = subjectTopics.length
  const progressPercentage =
    totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100)

  const subjectSessions = state.studySessions
    .filter((s) => s.subjectId === subject.id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))

  const totalMinutes = subjectSessions.reduce((acc, s) => acc + s.durationMinutes, 0)
  const todayMinutes = subjectSessions
    .filter((s) => s.date === todayKey)
    .reduce((acc, s) => acc + s.durationMinutes, 0)

  const last7Keys = new Set(getLastNDays(7, todayKey))
  const weeklyMinutes = subjectSessions
    .filter((s) => last7Keys.has(s.date))
    .reduce((acc, s) => acc + s.durationMinutes, 0)

  return {
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    todayMinutes,
    weeklyMinutes,
    completedTopics,
    totalTopics,
    progressPercentage,
    sessions: subjectSessions,
    topics: subjectTopics,
  }
}

export function getDailyStudySeries(sessions: StudySession[], days: number = 7, endDateKey: string = getTodayKey()) {
  const dateKeys = getLastNDays(days, endDateKey)
  const map = new Map<string, number>()
  for (const key of dateKeys) map.set(key, 0)

  for (const s of sessions) {
    if (map.has(s.date)) {
      map.set(s.date, (map.get(s.date) ?? 0) + s.durationMinutes)
    }
  }

  return dateKeys.map((dateKey) => {
    const minutes = map.get(dateKey) ?? 0
    return {
      date: dateKey,
      label: days <= 7 ? formatWeekdayShort(dateKey) : formatShortDate(dateKey),
      shortDate: formatShortDate(dateKey),
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
    }
  })
}

export function getWeeklyStudyTrends(sessions: StudySession[], weeks: number = 8, endDateKey: string = getTodayKey()) {
  const currentWeekStart = getWeekStartKey(endDateKey, 1)
  const buckets: { weekStart: string; label: string; minutes: number; hours: number }[] = []

  for (let i = weeks - 1; i >= 0; i--) {
    const weekStart = addDays(currentWeekStart, -i * 7)
    buckets.push({
      weekStart,
      label: formatShortDate(weekStart),
      minutes: 0,
      hours: 0,
    })
  }

  const bucketMap = new Map(buckets.map((b) => [b.weekStart, b]))
  for (const s of sessions) {
    const ws = getWeekStartKey(s.date, 1)
    const bucket = bucketMap.get(ws)
    if (bucket) {
      bucket.minutes += s.durationMinutes
      bucket.hours = Number((bucket.minutes / 60).toFixed(1))
    }
  }

  return buckets
}

export function getSubjectDistribution(subjects: Subject[], sessions: StudySession[]) {
  const subjectById = new Map(subjects.map((s) => [s.id, s]))
  const totals = new Map<string, number>()

  for (const session of sessions) {
    totals.set(session.subjectId, (totals.get(session.subjectId) ?? 0) + session.durationMinutes)
  }

  const items = Array.from(totals.entries())
    .map(([subjectId, minutes]) => {
      const subject = subjectById.get(subjectId)
      const name = subject
        ? subject.deletedAt
          ? `${subject.name} (Deleted)`
          : subject.archived
            ? `${subject.name} (Archived)`
            : subject.name
        : 'Removed Subject'
      const color = getColorSwatch(subject?.color ?? 'slate').hex
      return {
        subjectId,
        name,
        minutes,
        hours: Number((minutes / 60).toFixed(1)),
        color,
      }
    })
    .filter((item) => item.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)

  const totalMinutes = items.reduce((sum, i) => sum + i.minutes, 0)
  return items.map((item) => ({
    ...item,
    percentage: totalMinutes > 0 ? Math.round((item.minutes / totalMinutes) * 100) : 0,
  }))
}

export function getHabitCompletionTrend(habits: Habit[], logs: HabitLog[], days: number = 14, endDateKey: string = getTodayKey()) {
  const activeCount = Math.max(1, habits.filter((h) => !h.archived && !h.deletedAt).length)
  const dateKeys = getLastNDays(days, endDateKey)
  const logMap = new Map<string, Set<string>>()

  for (const log of logs) {
    if (!log.completed) continue
    if (!logMap.has(log.date)) logMap.set(log.date, new Set())
    logMap.get(log.date)!.add(log.habitId)
  }

  return dateKeys.map((dateKey) => {
    const completed = logMap.get(dateKey)?.size ?? 0
    const rate = Math.min(100, Math.round((completed / activeCount) * 100))
    return {
      date: dateKey,
      label: formatShortDate(dateKey),
      completed,
      rate,
    }
  })
}

export function getSleepSeries(state: AtlasState, days: number = 14, endDateKey: string = getTodayKey()) {
  const dateKeys = getLastNDays(days, endDateKey)
  const map = new Map(state.sleepLogs.map((l) => [l.date, l]))
  return dateKeys.map((dateKey) => {
    const entry = map.get(dateKey)
    return {
      date: dateKey,
      label: formatShortDate(dateKey),
      hours: entry?.hours ?? 0,
      quality: entry?.quality ?? 0,
      target: state.settings.profile.sleepTargetHours,
    }
  })
}

export function getGoalCompletionSummary(goals: Goal[]) {
  const total = goals.filter((g) => g.status !== 'archived').length
  const completed = goals.filter((g) => g.status === 'completed' || g.progress >= 100).length
  const active = goals.filter((g) => g.status === 'active' && g.progress < 100).length
  const avgProgress =
    total === 0
      ? 0
      : Math.round(
          goals
            .filter((g) => g.status !== 'archived')
            .reduce((sum, g) => sum + g.progress, 0) / total,
        )

  const byCategoryMap = new Map<string, { category: string; count: number; avgProgress: number; totalProgress: number }>()
  for (const g of goals.filter((item) => item.status !== 'archived')) {
    const current = byCategoryMap.get(g.category) ?? {
      category: g.category,
      count: 0,
      avgProgress: 0,
      totalProgress: 0,
    }
    current.count += 1
    current.totalProgress += g.progress
    current.avgProgress = Math.round(current.totalProgress / current.count)
    byCategoryMap.set(g.category, current)
  }

  return {
    total,
    completed,
    active,
    avgProgress,
    byCategory: Array.from(byCategoryMap.values()),
  }
}

export function getActivityHeatmap(state: AtlasState, days: number = 91, endDateKey: string = getTodayKey()) {
  const dateKeys = getLastNDays(days, endDateKey)
  const studyByDate = new Map<string, number>()
  const habitsByDate = new Map<string, number>()

  for (const s of state.studySessions) {
    studyByDate.set(s.date, (studyByDate.get(s.date) ?? 0) + s.durationMinutes)
  }
  for (const l of state.habitLogs) {
    if (l.completed) {
      habitsByDate.set(l.date, (habitsByDate.get(l.date) ?? 0) + 1)
    }
  }

  return dateKeys.map((dateKey) => {
    const studyMinutes = studyByDate.get(dateKey) ?? 0
    const habitCount = habitsByDate.get(dateKey) ?? 0
    // Score combines study effort and habit completions
    const score = Math.round(studyMinutes / 30) + habitCount
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (score >= 8) level = 4
    else if (score >= 5) level = 3
    else if (score >= 3) level = 2
    else if (score >= 1) level = 1

    return {
      date: dateKey,
      studyMinutes,
      habitCount,
      score,
      level,
    }
  })
}

export function getRecentActivityFeed(state: AtlasState, limit: number = 10): ActivityFeedItem[] {
  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]))
  const habitMap = new Map(state.habits.map((h) => [h.id, h]))
  const items: ActivityFeedItem[] = []

  for (const s of state.studySessions) {
    const subj = subjectMap.get(s.subjectId)
    items.push({
      id: `study-${s.id}`,
      type: 'study',
      title: `${subj?.name ?? 'Study'} • ${formatMinutesToHours(s.durationMinutes)}`,
      subtitle: s.notes || (s.source === 'timer' ? 'Completed focus timer session' : 'Logged study session'),
      timestamp: s.timestamp,
      color: subj?.color ?? 'blue',
    })
  }

  for (const log of state.habitLogs) {
    if (!log.completed) continue
    const habit = habitMap.get(log.habitId)
    if (!habit) continue
    items.push({
      id: `habit-${log.id}`,
      type: 'habit',
      title: `Completed ${habit.name}`,
      subtitle: `${habit.category} habit`,
      timestamp: log.completedAt,
      color: habit.color,
    })
  }

  for (const goal of state.goals) {
    items.push({
      id: `goal-${goal.id}`,
      type: 'goal',
      title: `${goal.title} (${goal.progress}%)`,
      subtitle: goal.status === 'completed' ? 'Goal achieved' : `${goal.category} goal updated`,
      timestamp: goal.updatedAt,
      color: goal.status === 'completed' ? 'emerald' : 'indigo',
    })
  }

  return items
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, limit)
}
