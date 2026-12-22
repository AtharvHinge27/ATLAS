import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Flame,
  Moon,
  Plus,
  SlidersHorizontal,
  Target,
  Timer,
} from 'lucide-react'
import { StudyBarChart, SubjectDistributionPie } from '@/components/charts/ChartPrimitives'
import { SleepLogModal } from '@/components/forms/SleepLogModal'
import { StudySessionModal } from '@/components/forms/StudySessionModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Dialog'
import { ProgressBar, Switch } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { DashboardWidgetId, NavSection } from '@/types/atlas'
import {
  calculateOverallStreak,
  getDailyStudySeries,
  getRecentActivityFeed,
  getSubjectDistribution,
  getTodayHabitStats,
} from '@/utils/analyticsUtils'
import { getColorSwatch } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import {
  formatLongDate,
  formatMinutesToHours,
  formatRelativeDays,
  formatRelativeTimestamp,
  getTimeGreeting,
  getTodayKey,
} from '@/utils/dateUtils'
import { getLucideIcon } from '@/utils/iconMap'

export function OverviewPage({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const { state, toggleHabitForDate, toggleWidgetVisibility } = useAtlasStore()
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [studyModalOpen, setStudyModalOpen] = useState(false)
  const [sleepModalOpen, setSleepModalOpen] = useState(false)

  const today = getTodayKey()
  const { greeting, message } = getTimeGreeting()
  const widgets = state.settings.widgets

  const totalStudyMinutes = state.studySessions.reduce((sum, s) => sum + s.durationMinutes, 0)
  const todayStudyMinutes = state.studySessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + s.durationMinutes, 0)

  const habitStats = getTodayHabitStats(state.habits, state.habitLogs, today)
  const overallStreak = calculateOverallStreak(state, today)
  const activeGoals = state.goals.filter((g) => g.status === 'active' && g.progress < 100)
  const latestSleep = [...state.sleepLogs].sort((a, b) => b.date.localeCompare(a.date))[0]

  const weeklySeries = getDailyStudySeries(state.studySessions, 7, today)
  const distribution = getSubjectDistribution(state.subjects, state.studySessions)
  const activeHabits = state.habits.filter((h) => !h.archived && !h.deletedAt)
  const recentActivity = getRecentActivityFeed(state, 6)

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Overview
          </h1>
          <p className="text-xs text-muted-foreground">
            Your daily command center across learning, habits, goals, and recovery.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize
          </Button>
          <Button variant="outline" size="sm" onClick={() => setStudyModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Log Study
          </Button>
          <Button size="sm" onClick={() => onNavigate('timer')}>
            <Timer className="h-3.5 w-3.5" />
            Focus Session
          </Button>
        </div>
      </div>

      {/* A. Welcome Section */}
      {widgets.welcome.visible && (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span>{formatLongDate(today)}</span>
                <span>•</span>
                <span className="text-accent">
                  {state.meta.mode === 'demo' ? 'Demo Workspace' : 'Personal Workspace'}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                {greeting}, {state.settings.profile.name}.
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl">{message}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0 rounded-xl border border-border bg-muted/40 px-4 py-3">
              <div>
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Today&apos;s Focus
                </p>
                <p className="mt-0.5 text-lg font-semibold font-mono text-foreground">
                  {formatMinutesToHours(todayStudyMinutes)}
                  <span className="text-xs font-normal text-muted-foreground">
                    {' '}
                    / {formatMinutesToHours(state.settings.profile.dailyStudyTargetMinutes)}
                  </span>
                </p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                  Habits
                </p>
                <p className="mt-0.5 text-lg font-semibold font-mono text-foreground">
                  {habitStats.completedCount}/{habitStats.totalCount}
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* B. Statistics Cards */}
      {widgets.stats.visible && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Total Study</span>
              <Clock className="h-4 w-4 text-blue-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight font-mono">
              {(totalStudyMinutes / 60).toFixed(1)}h
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {formatMinutesToHours(todayStudyMinutes)} logged today
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Today&apos;s Habits</span>
              <Check className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight font-mono">
              {habitStats.percentage}%
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {habitStats.completedCount} of {habitStats.totalCount} completed
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Current Streak</span>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight font-mono">
              {overallStreak}d
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Consecutive active days</p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Active Goals</span>
              <Target className="h-4 w-4 text-violet-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight font-mono">
              {activeGoals.length}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {state.goals.filter((g) => g.status === 'completed').length} completed overall
            </p>
          </Card>

          <Card
            onClick={() => setSleepModalOpen(true)}
            className="p-4 col-span-2 md:col-span-1 cursor-pointer hover:border-foreground/25"
            title="Click to log sleep"
          >
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-medium">Sleep Duration</span>
              <Moon className="h-4 w-4 text-cyan-500" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight font-mono">
              {latestSleep ? `${latestSleep.hours}h` : '—'}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Target {state.settings.profile.sleepTargetHours}h • Tap to log
            </p>
          </Card>
        </div>
      )}

      {/* Bento Grid: Charts Row */}
      {(widgets.productivityChart.visible || widgets.learningDistribution.visible) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {widgets.productivityChart.visible && (
            <Card
              className={cn(
                widgets.learningDistribution.visible ? 'lg:col-span-7' : 'lg:col-span-12',
              )}
            >
              <CardHeader>
                <div>
                  <CardTitle>Weekly Productivity</CardTitle>
                  <CardDescription>Daily study hours over the past 7 days</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('analytics')}>
                  Analytics <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                <StudyBarChart data={weeklySeries} height={225} unitLabel="Study" />
              </CardContent>
            </Card>
          )}

          {widgets.learningDistribution.visible && (
            <Card
              className={cn(
                widgets.productivityChart.visible ? 'lg:col-span-5' : 'lg:col-span-12',
              )}
            >
              <CardHeader>
                <div>
                  <CardTitle>Learning Distribution</CardTitle>
                  <CardDescription>Time allocation across subjects</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('learning')}>
                  Subjects <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent>
                <SubjectDistributionPie data={distribution} height={205} />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Bento Grid: Habits, Goals & Activity */}
      {(widgets.todayHabits.visible ||
        widgets.activeGoals.visible ||
        widgets.recentActivity.visible) && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
          {/* E. Today's Habits */}
          {widgets.todayHabits.visible && (
            <Card className="xl:col-span-4 flex flex-col">
              <CardHeader>
                <div>
                  <CardTitle>Today&apos;s Habits</CardTitle>
                  <CardDescription>
                    {habitStats.completedCount} of {habitStats.totalCount} completed
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('habits')}>
                  All <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <ProgressBar value={habitStats.percentage} colorHex="#10b981" />
                {activeHabits.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No active habits yet. Create your first routine in Habits.
                  </p>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    {activeHabits.slice(0, 6).map((habit) => {
                      const done = habitStats.completedIds.has(habit.id)
                      const Icon = getLucideIcon(habit.icon)
                      const swatch = getColorSwatch(habit.color)
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={() => toggleHabitForDate(habit.id, today)}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer',
                            done
                              ? 'border-emerald-500/25 bg-emerald-500/5'
                              : 'border-border/70 hover:bg-muted/50',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                                swatch.softBg,
                                swatch.text,
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  'truncate text-xs font-medium',
                                  done ? 'line-through text-muted-foreground' : 'text-foreground',
                                )}
                              >
                                {habit.name}
                              </p>
                              <p className="text-[10px] text-muted-foreground">{habit.category}</p>
                            </div>
                          </div>
                          <span
                            className={cn(
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                              done
                                ? 'border-emerald-500 bg-emerald-500 text-white animate-check-pop'
                                : 'border-border bg-background',
                            )}
                          >
                            {done && <Check className="h-3 w-3 stroke-[2.5]" />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* F. Active Goals */}
          {widgets.activeGoals.visible && (
            <Card className="xl:col-span-4 flex flex-col">
              <CardHeader>
                <div>
                  <CardTitle>Active Goals</CardTitle>
                  <CardDescription>Milestones & upcoming deadlines</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate('goals')}>
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                {activeGoals.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    No active goals. Set a measurable milestone in Goals.
                  </p>
                ) : (
                  activeGoals.slice(0, 4).map((goal) => {
                    const rel = formatRelativeDays(goal.deadline, today)
                    return (
                      <div
                        key={goal.id}
                        className="rounded-xl border border-border/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {goal.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground">{goal.category}</p>
                          </div>
                          <Badge
                            variant={
                              rel.isOverdue ? 'danger' : rel.isSoon ? 'warning' : 'default'
                            }
                          >
                            {rel.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <ProgressBar value={goal.progress} />
                          <span className="text-[11px] font-mono font-medium text-muted-foreground w-8 text-right">
                            {goal.progress}%
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>
          )}

          {/* G. Recent Activity */}
          {widgets.recentActivity.visible && (
            <Card className="md:col-span-2 xl:col-span-4 flex flex-col">
              <CardHeader>
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Study sessions, habits & goal updates</CardDescription>
                </div>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="flex-1">
                {recentActivity.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Activity will appear here as you study and check off habits.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {recentActivity.map((item) => {
                      const swatch = getColorSwatch(item.color ?? 'blue')
                      return (
                        <div key={item.id} className="flex items-start gap-3">
                          <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', swatch.dot)} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-foreground">
                              {item.title}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {item.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatRelativeTimestamp(item.timestamp)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Customize Dashboard Widgets Modal */}
      <Modal
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        title="Customize Overview Widgets"
        description="Show or hide dashboard cards to fit your personal workflow."
        maxWidth="sm"
      >
        <div className="space-y-3">
          {(Object.keys(widgets) as DashboardWidgetId[]).map((widgetId) => {
            const pref = widgets[widgetId]
            return (
              <div
                key={widgetId}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{pref.label}</p>
                  <p className="text-xs text-muted-foreground">{pref.description}</p>
                </div>
                <Switch
                  checked={pref.visible}
                  onCheckedChange={() => toggleWidgetVisibility(widgetId)}
                />
              </div>
            )
          })}
        </div>
      </Modal>

      <StudySessionModal open={studyModalOpen} onOpenChange={setStudyModalOpen} />
      <SleepLogModal open={sleepModalOpen} onOpenChange={setSleepModalOpen} />
    </div>
  )
}
