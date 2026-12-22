export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTodayKey(): string {
  return toDateKey(new Date())
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function addDays(dateKey: string, days: number): string {
  const d = parseDateKey(dateKey)
  d.setDate(d.getDate() + days)
  return toDateKey(d)
}

export function getLastNDays(n: number, endDateKey: string = getTodayKey()): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    days.push(addDays(endDateKey, -i))
  }
  return days
}

export function getWeekStartKey(dateKey: string, weekStartsOn: 0 | 1 = 1): string {
  const d = parseDateKey(dateKey)
  const day = d.getDay()
  const diff = (day - weekStartsOn + 7) % 7
  d.setDate(d.getDate() - diff)
  return toDateKey(d)
}

export function getWeekDates(dateKey: string, weekStartsOn: 0 | 1 = 1): string[] {
  const start = getWeekStartKey(dateKey, weekStartsOn)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function getMonthGridDates(year: number, monthIndex: number, weekStartsOn: 0 | 1 = 1): string[] {
  const firstOfMonth = new Date(year, monthIndex, 1)
  const startKey = getWeekStartKey(toDateKey(firstOfMonth), weekStartsOn)
  // 42 cells (6 rows x 7 days) ensures uniform monthly grid
  return Array.from({ length: 42 }, (_, i) => addDays(startKey, i))
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatLongDate(dateKey: string): string {
  const d = parseDateKey(dateKey)
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatWeekdayShort(dateKey: string): string {
  const d = parseDateKey(dateKey)
  return d.toLocaleDateString('en-US', { weekday: 'short' })
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes <= 0) return '0h'
  const hrs = Math.floor(minutes / 60)
  const mins = Math.round(minutes % 60)
  if (hrs === 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

export function formatRelativeDays(targetDateKey: string, fromDateKey: string = getTodayKey()): {
  label: string
  days: number
  isOverdue: boolean
  isSoon: boolean
} {
  const target = parseDateKey(targetDateKey).getTime()
  const from = parseDateKey(fromDateKey).getTime()
  const diffDays = Math.round((target - from) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return {
      label: `${Math.abs(diffDays)}d overdue`,
      days: diffDays,
      isOverdue: true,
      isSoon: false,
    }
  }
  if (diffDays === 0) {
    return { label: 'Due today', days: 0, isOverdue: false, isSoon: true }
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', days: 1, isOverdue: false, isSoon: true }
  }
  if (diffDays <= 7) {
    return { label: `${diffDays}d left`, days: diffDays, isOverdue: false, isSoon: true }
  }
  return { label: `${diffDays}d left`, days: diffDays, isOverdue: false, isSoon: false }
}

export function getTimeGreeting(date: Date = new Date()): {
  greeting: string
  message: string
} {
  const hour = date.getHours()
  if (hour < 12) {
    return {
      greeting: 'Good morning',
      message: 'Small focused blocks build unstoppable momentum.',
    }
  }
  if (hour < 17) {
    return {
      greeting: 'Good afternoon',
      message: 'Protect your attention and finish what matters today.',
    }
  }
  return {
    greeting: 'Good evening',
    message: 'Reflect on today’s progress and set up tomorrow cleanly.',
  }
}

export function formatRelativeTimestamp(isoTimestamp: string): string {
  const now = Date.now()
  const then = new Date(isoTimestamp).getTime()
  const diffMin = Math.max(0, Math.floor((now - then) / 60000))
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDays = Math.floor(diffHr / 24)
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  return new Date(isoTimestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
