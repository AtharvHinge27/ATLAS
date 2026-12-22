import { useState } from 'react'
import {
  ActivityHeatmapGrid,
  StudyBarChart,
  SubjectDistributionPie,
  TrendAreaChart,
} from '@/components/charts/ChartPrimitives'
import { SleepLogModal } from '@/components/forms/SleepLogModal'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import {
  getActivityHeatmap,
  getDailyStudySeries,
  getGoalCompletionSummary,
  getHabitCompletionTrend,
  getSleepSeries,
  getSubjectDistribution,
  getWeeklyStudyTrends,
} from '@/utils/analyticsUtils'
import { cn } from '@/utils/cn'
import { getTodayKey } from '@/utils/dateUtils'

export function AnalyticsPage() {
  const { state } = useAtlasStore()
  const [studyRange, setStudyRange] = useState<7 | 14 | 30>(14)
  const [sleepModalOpen, setSleepModalOpen] = useState(false)

  const today = getTodayKey()
  const dailySeries = getDailyStudySeries(state.studySessions, studyRange, today)
  const weeklyTrends = getWeeklyStudyTrends(state.studySessions, 8, today)
  const monthlySeries = getDailyStudySeries(state.studySessions, 30, today)
  const subjectDist = getSubjectDistribution(state.subjects, state.studySessions)
  const habitTrend = getHabitCompletionTrend(state.habits, state.habitLogs, 14, today)
  const sleepSeries = getSleepSeries(state, 14, today)
  const goalSummary = getGoalCompletionSummary(state.goals)
  const heatmapCells = getActivityHeatmap(state, 91, today)

  const totalStudyHours = (
    state.studySessions.reduce((s, item) => s + item.durationMinutes, 0) / 60
  ).toFixed(1)

  const avgHabitRate =
    habitTrend.length === 0
      ? 0
      : Math.round(habitTrend.reduce((sum, d) => sum + d.rate, 0) / habitTrend.length)

  const loggedSleepDays = sleepSeries.filter((s) => s.hours > 0)
  const avgSleep =
    loggedSleepDays.length === 0
      ? '—'
      : `${(loggedSleepDays.reduce((sum, d) => sum + d.hours, 0) / loggedSleepDays.length).toFixed(1)}h`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Analytics
          </h1>
          <p className="text-xs text-muted-foreground">
            Live telemetry computed directly from your study sessions, habits, sleep, and goals.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSleepModalOpen(true)}>
          Log Sleep
        </Button>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Cumulative Study</p>
          <p className="mt-1 text-2xl font-semibold font-mono">{totalStudyHours}h</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Across {state.studySessions.length} sessions
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">14d Habit Adherence</p>
          <p className="mt-1 text-2xl font-semibold font-mono">{avgHabitRate}%</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Average daily completion</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">14d Avg Sleep</p>
          <p className="mt-1 text-2xl font-semibold font-mono">{avgSleep}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Target {state.settings.profile.sleepTargetHours}h/night
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Goal Completion</p>
          <p className="mt-1 text-2xl font-semibold font-mono">{goalSummary.avgProgress}%</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {goalSummary.completed}/{goalSummary.total} goals finished
          </p>
        </Card>
      </div>

      {/* Row 1: Daily Study + Subject Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Daily Study Hours</CardTitle>
              <CardDescription>Focused output across recent days</CardDescription>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setStudyRange(days)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors',
                    studyRange === days
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {days}d
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <StudyBarChart data={dailySeries} height={235} unitLabel="Study" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Subject-wise Distribution</CardTitle>
              <CardDescription>Includes archived/soft-deleted historical records</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <SubjectDistributionPie data={subjectDist} height={225} />
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Weekly Trends + Monthly Productivity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Study Trends</CardTitle>
              <CardDescription>8-week study volume progression</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TrendAreaChart
              data={weeklyTrends}
              dataKey="hours"
              name="Weekly Hours"
              color="#3b82f6"
              suffix="h"
              height={220}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Monthly Productivity</CardTitle>
              <CardDescription>30-day study trajectory</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TrendAreaChart
              data={monthlySeries}
              dataKey="hours"
              name="Hours"
              color="#8b5cf6"
              suffix="h"
              height={220}
            />
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Habit Completion + Sleep Consistency */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Habit Completion Rate</CardTitle>
              <CardDescription>Daily adherence percentage over last 14 days</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TrendAreaChart
              data={habitTrend}
              dataKey="rate"
              name="Completion"
              color="#10b981"
              suffix="%"
              height={220}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Sleep Consistency</CardTitle>
              <CardDescription>Nightly sleep hours over last 14 days</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <TrendAreaChart
              data={sleepSeries}
              dataKey="hours"
              name="Sleep"
              color="#06b6d4"
              suffix="h"
              height={220}
            />
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Goal Completion + Activity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Goal Completion by Category</CardTitle>
              <CardDescription>Average progress across active and completed goals</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {goalSummary.byCategory.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No goals logged yet.
              </p>
            ) : (
              goalSummary.byCategory.map((row) => (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {row.category}{' '}
                      <span className="text-muted-foreground">({row.count})</span>
                    </span>
                    <span className="font-mono text-foreground">{row.avgProgress}%</span>
                  </div>
                  <ProgressBar value={row.avgProgress} colorHex="#6366f1" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Activity Heatmap</CardTitle>
              <CardDescription>Combined daily study output & habit completions</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ActivityHeatmapGrid cells={heatmapCells} />
          </CardContent>
        </Card>
      </div>

      <SleepLogModal open={sleepModalOpen} onOpenChange={setSleepModalOpen} />
    </div>
  )
}
