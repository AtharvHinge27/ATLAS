import { useState } from 'react'
import { CalendarClock, Check, Edit2, Plus, Target, Trash2 } from 'lucide-react'
import { GoalFormModal } from '@/components/forms/GoalFormModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/ColorIconPicker'
import { ProgressBar } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { Goal, GoalPriority } from '@/types/atlas'
import { getGoalCompletionSummary } from '@/utils/analyticsUtils'
import { cn } from '@/utils/cn'
import { formatRelativeDays, formatShortDate, getTodayKey } from '@/utils/dateUtils'

const PRIORITY_BADGE: Record<GoalPriority, { label: string; variant: 'default' | 'info' | 'warning' | 'danger' }> = {
  low: { label: 'Low', variant: 'default' },
  medium: { label: 'Medium', variant: 'info' },
  high: { label: 'High', variant: 'warning' },
  critical: { label: 'Critical', variant: 'danger' },
}

export function GoalsPage() {
  const { state, toggleMilestone, updateGoal, deleteGoal } = useAtlasStore()
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [formOpen, setFormOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [quickMilestone, setQuickMilestone] = useState<Record<string, string>>({})
  const { addMilestone } = useAtlasStore()

  const today = getTodayKey()
  const summary = getGoalCompletionSummary(state.goals)
  const categories = ['All', ...Array.from(new Set(state.goals.map((g) => g.category)))]

  const visibleGoals = state.goals.filter((g) => {
    if (statusFilter === 'active' && g.status !== 'active') return false
    if (statusFilter === 'completed' && g.status !== 'completed') return false
    if (categoryFilter !== 'All' && g.category !== categoryFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Goals
          </h1>
          <p className="text-xs text-muted-foreground">
            Long-horizon outcomes broken into measurable milestones and deadlines.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingGoal(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Goal
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Active Goals</p>
          <p className="mt-1 text-xl font-semibold font-mono">{summary.active}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Completed</p>
          <p className="mt-1 text-xl font-semibold font-mono">{summary.completed}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Average Progress</p>
          <p className="mt-1 text-xl font-semibold font-mono">{summary.avgProgress}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Goals</p>
          <p className="mt-1 text-xl font-semibold font-mono">{summary.total}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer',
                statusFilter === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                categoryFilter === cat
                  ? 'bg-accent text-accent-foreground'
                  : 'border border-border text-muted-foreground hover:text-foreground',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Goal Cards */}
      {visibleGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No goals match this view"
          description="Create an academic, career, fitness, or personal goal with milestones."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingGoal(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Create Goal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => {
            const rel = formatRelativeDays(goal.deadline, today)
            const prio = PRIORITY_BADGE[goal.priority]

            return (
              <Card key={goal.id} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge>{goal.category}</Badge>
                        <Badge variant={prio.variant}>{prio.label}</Badge>
                        {goal.status === 'completed' ? (
                          <Badge variant="success">Completed</Badge>
                        ) : (
                          <Badge
                            variant={
                              rel.isOverdue ? 'danger' : rel.isSoon ? 'warning' : 'default'
                            }
                          >
                            <CalendarClock className="h-3 w-3" />
                            {rel.label}
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-foreground">{goal.title}</h3>
                      {goal.description && (
                        <p className="text-xs text-muted-foreground">{goal.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal)
                          setFormOpen(true)
                        }}
                        aria-label="Edit goal"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        aria-label="Delete goal"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {formatShortDate(goal.startDate)} → {formatShortDate(goal.deadline)}
                      </span>
                      <span className="font-mono font-semibold text-foreground">
                        {goal.progress}%
                      </span>
                    </div>
                    <ProgressBar
                      value={goal.progress}
                      colorHex={goal.status === 'completed' ? '#10b981' : '#3b82f6'}
                    />
                    {!goal.autoProgress && (
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={goal.progress}
                        onChange={(e) => {
                          const p = Number(e.target.value)
                          updateGoal(goal.id, {
                            progress: p,
                            status: p >= 100 ? 'completed' : 'active',
                          })
                        }}
                        className="w-full accent-accent pt-1"
                      />
                    )}
                  </div>

                  {/* Milestones */}
                  <div className="space-y-1.5 pt-1">
                    {goal.milestones.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        onClick={() => toggleMilestone(goal.id, ms.id)}
                        className="flex w-full items-center gap-2.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-left text-xs hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <span
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            ms.completed
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-border bg-background',
                          )}
                        >
                          {ms.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span
                          className={cn(
                            'truncate',
                            ms.completed ? 'line-through text-muted-foreground' : 'text-foreground',
                          )}
                        >
                          {ms.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inline Add Milestone */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const text = quickMilestone[goal.id] ?? ''
                    if (!text.trim()) return
                    addMilestone(goal.id, text)
                    setQuickMilestone((prev) => ({ ...prev, [goal.id]: '' }))
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-border/60"
                >
                  <input
                    type="text"
                    value={quickMilestone[goal.id] ?? ''}
                    onChange={(e) =>
                      setQuickMilestone((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    placeholder="Quick-add milestone..."
                    className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <Button type="submit" variant="ghost" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </form>
              </Card>
            )
          })}
        </div>
      )}

      <GoalFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialGoal={editingGoal}
      />
    </div>
  )
}
