import { useState } from 'react'
import {
  Archive,
  Check,
  Edit2,
  Flame,
  FolderArchive,
  Moon,
  Plus,
  Trash2,
} from 'lucide-react'
import { HabitFormModal } from '@/components/forms/HabitFormModal'
import { SleepLogModal } from '@/components/forms/SleepLogModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/ColorIconPicker'
import { Select } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { Habit } from '@/types/atlas'
import { calculateHabitStreak, getTodayHabitStats } from '@/utils/analyticsUtils'
import { getColorSwatch } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import {
  formatShortDate,
  formatWeekdayShort,
  getLastNDays,
  getTodayKey,
  getWeekDates,
} from '@/utils/dateUtils'
import { getLucideIcon } from '@/utils/iconMap'

export function HabitsPage() {
  const { state, toggleHabitForDate, archiveHabit, softDeleteHabit } = useAtlasStore()
  const [formOpen, setFormOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)
  const [sleepModalOpen, setSleepModalOpen] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [heatmapHabitId, setHeatmapHabitId] = useState<string>('all')

  const today = getTodayKey()
  const weekDates = getWeekDates(today, state.settings.weekStartsOn)
  const last30Days = getLastNDays(30, today)

  const nonDeletedHabits = state.habits.filter((h) => !h.deletedAt)
  const archivedCount = nonDeletedHabits.filter((h) => h.archived).length
  const visibleHabits = nonDeletedHabits.filter((h) =>
    showArchived ? h.archived : !h.archived,
  )

  const todayStats = getTodayHabitStats(state.habits, state.habitLogs, today)

  // Map habitId -> Set<dateKey>
  const completedByHabit = new Map<string, Set<string>>()
  for (const log of state.habitLogs) {
    if (!log.completed) continue
    if (!completedByHabit.has(log.habitId)) completedByHabit.set(log.habitId, new Set())
    completedByHabit.get(log.habitId)!.add(log.date)
  }

  // Monthly heatmap calculation
  const activeCount = Math.max(1, nonDeletedHabits.filter((h) => !h.archived).length)
  const monthlyCells = last30Days.map((dateKey) => {
    if (heatmapHabitId === 'all') {
      let done = 0
      for (const h of nonDeletedHabits.filter((item) => !item.archived)) {
        if (completedByHabit.get(h.id)?.has(dateKey)) done += 1
      }
      const ratio = done / activeCount
      return { date: dateKey, done, ratio }
    }
    const done = completedByHabit.get(heatmapHabitId)?.has(dateKey) ? 1 : 0
    return { date: dateKey, done, ratio: done }
  })

  const bestStreak = nonDeletedHabits.reduce((max, h) => {
    const s = calculateHabitStreak(h, state.habitLogs, today)
    return Math.max(max, s)
  }, 0)

  const openCreate = () => {
    setEditingHabit(null)
    setFormOpen(true)
  }

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit)
    setFormOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Habits
          </h1>
          <p className="text-xs text-muted-foreground">
            Build durable routines with daily check-ins, weekly matrices, and monthly heatmaps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setSleepModalOpen(true)}>
            <Moon className="h-3.5 w-3.5" />
            Log Sleep
          </Button>
          {archivedCount > 0 && (
            <Button
              variant={showArchived ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowArchived((v) => !v)}
            >
              <FolderArchive className="h-3.5 w-3.5" />
              Archived ({archivedCount})
            </Button>
          )}
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" />
            New Habit
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Today&apos;s Completion</p>
          <p className="mt-1 text-xl font-semibold font-mono">{todayStats.percentage}%</p>
          <ProgressBar value={todayStats.percentage} colorHex="#10b981" className="mt-2" />
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Checked Off Today</p>
          <p className="mt-1 text-xl font-semibold font-mono">
            {todayStats.completedCount}/{todayStats.totalCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Top Active Streak</p>
          <p className="mt-1 text-xl font-semibold font-mono">{bestStreak}d</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Logged Check-ins</p>
          <p className="mt-1 text-xl font-semibold font-mono">{state.habitLogs.length}</p>
        </Card>
      </div>

      {/* Weekly Calendar Matrix */}
      {visibleHabits.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-5 w-5" />}
          title={showArchived ? 'No archived habits' : 'No habits created yet'}
          description={
            showArchived
              ? 'Archived habits remain stored with full historical logs.'
              : 'Add daily or weekly habits like Exercise, Meditation, or Deep Work.'
          }
          action={
            !showArchived && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Create Habit
              </Button>
            )
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Habit Matrix</CardTitle>
              <CardDescription>Click any day cell to toggle completion</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b border-border text-[11px] font-medium text-muted-foreground">
                  <th className="py-2.5 pr-4 text-left font-medium">Habit</th>
                  {weekDates.map((dk) => (
                    <th key={dk} className="py-2.5 px-1.5 text-center font-medium">
                      <div className={cn(dk === today && 'text-accent font-semibold')}>
                        {formatWeekdayShort(dk)}
                      </div>
                      <div className="text-[10px] opacity-70">{formatShortDate(dk)}</div>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right font-medium">Streak</th>
                  <th className="py-2.5 px-3 text-right font-medium">30d Rate</th>
                  <th className="py-2.5 pl-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {visibleHabits.map((habit) => {
                  const Icon = getLucideIcon(habit.icon)
                  const swatch = getColorSwatch(habit.color)
                  const streak = calculateHabitStreak(habit, state.habitLogs, today)
                  const dateSet = completedByHabit.get(habit.id) ?? new Set<string>()
                  const done30 = last30Days.filter((d) => dateSet.has(d)).length
                  const rate30 = Math.round((done30 / 30) * 100)

                  return (
                    <tr key={habit.id} className="group hover:bg-muted/30 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                              swatch.softBg,
                              swatch.text,
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate max-w-[200px]">
                              {habit.name}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <Badge>{habit.category}</Badge>
                              <span className="text-[10px] text-muted-foreground capitalize">
                                {habit.frequency}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {weekDates.map((dk) => {
                        const completed = dateSet.has(dk)
                        return (
                          <td key={dk} className="py-3 px-1.5 text-center">
                            <button
                              type="button"
                              onClick={() => toggleHabitForDate(habit.id, dk)}
                              aria-label={`Toggle ${habit.name} on ${dk}`}
                              className={cn(
                                'mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition-all cursor-pointer',
                                completed
                                  ? 'text-white border-transparent animate-check-pop'
                                  : 'border-border/80 bg-background hover:border-foreground/30',
                              )}
                              style={completed ? { backgroundColor: swatch.hex } : undefined}
                            >
                              {completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                            </button>
                          </td>
                        )
                      })}

                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-foreground">
                        {streak} {habit.frequency === 'weekly' ? 'w' : 'd'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-muted-foreground">
                        {rate30}%
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(habit)}
                            title="Edit habit"
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => archiveHabit(habit.id, !habit.archived)}
                            title={habit.archived ? 'Restore habit' : 'Archive habit'}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => softDeleteHabit(habit.id)}
                            title="Delete habit (preserves historical logs)"
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Monthly Heatmap & Historical Records */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Monthly Consistency Heatmap</CardTitle>
              <CardDescription>30-day completion density</CardDescription>
            </div>
            <div className="w-44">
              <Select
                value={heatmapHabitId}
                onChange={(e) => setHeatmapHabitId(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="all">All Active Habits</option>
                {nonDeletedHabits
                  .filter((h) => !h.archived)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-2">
              {monthlyCells.map((cell) => {
                const bgClass =
                  cell.ratio === 0
                    ? 'bg-muted/80'
                    : cell.ratio < 0.4
                      ? 'bg-emerald-500/25'
                      : cell.ratio < 0.75
                        ? 'bg-emerald-500/55'
                        : 'bg-emerald-500'
                return (
                  <div
                    key={cell.date}
                    title={`${formatShortDate(cell.date)}: ${cell.done} completed`}
                    className={cn(
                      'aspect-square rounded-md border border-border/50 flex items-center justify-center text-[10px] font-mono',
                      bgClass,
                      cell.ratio >= 0.75 ? 'text-white' : 'text-muted-foreground',
                    )}
                  >
                    {cell.date.slice(8)}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Recent Check-ins</CardTitle>
              <CardDescription>Latest historical habit completions</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[260px] overflow-y-auto">
            {state.habitLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No historical records yet.
              </p>
            ) : (
              state.habitLogs.slice(0, 15).map((log) => {
                const habit = state.habits.find((h) => h.id === log.habitId)
                if (!habit) return null
                const swatch = getColorSwatch(habit.color)
                return (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn('h-2 w-2 rounded-full shrink-0', swatch.dot)} />
                      <span className="truncate font-medium text-foreground">{habit.name}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {formatShortDate(log.date)}
                    </span>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      <HabitFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialHabit={editingHabit}
      />
      <SleepLogModal open={sleepModalOpen} onOpenChange={setSleepModalOpen} />
    </div>
  )
}
