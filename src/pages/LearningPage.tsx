import { useState } from 'react'
import {
  Archive,
  BookOpen,
  ChevronRight,
  Clock,
  FolderArchive,
  Plus,
  Search,
} from 'lucide-react'
import { StudySessionModal } from '@/components/forms/StudySessionModal'
import { SubjectFormModal } from '@/components/forms/SubjectFormModal'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/ColorIconPicker'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import { getSubjectStats } from '@/utils/analyticsUtils'
import { getColorSwatch } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import { formatMinutesToHours, getTodayKey } from '@/utils/dateUtils'
import { getLucideIcon } from '@/utils/iconMap'

export function LearningPage({
  onSelectSubject,
}: {
  onSelectSubject: (subjectId: string) => void
}) {
  const { state, archiveSubject } = useAtlasStore()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [sessionModalOpen, setSessionModalOpen] = useState(false)
  const [sessionSubjectId, setSessionSubjectId] = useState<string | undefined>(undefined)

  const today = getTodayKey()
  const nonDeleted = state.subjects.filter((s) => !s.deletedAt)
  const archivedCount = nonDeleted.filter((s) => s.archived).length

  const visibleSubjects = nonDeleted.filter((s) => {
    if (showArchived ? !s.archived : s.archived) return false
    if (categoryFilter !== 'All' && s.category !== categoryFilter) return false
    if (
      search.trim() &&
      !s.name.toLowerCase().includes(search.toLowerCase()) &&
      !s.description.toLowerCase().includes(search.toLowerCase())
    ) {
      return false
    }
    return true
  })

  const categories = [
    'All',
    ...Array.from(new Set(nonDeleted.map((s) => s.category))),
  ]

  const totalMinutes = state.studySessions.reduce((acc, s) => acc + s.durationMinutes, 0)
  const todayMinutes = state.studySessions
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + s.durationMinutes, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Learning
          </h1>
          <p className="text-xs text-muted-foreground">
            Create unlimited subjects, organize topics, and track deep study hours.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSessionSubjectId(undefined)
              setSessionModalOpen(true)
            }}
          >
            <Clock className="h-3.5 w-3.5" />
            Record Session
          </Button>
          <Button size="sm" onClick={() => setAddModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Subject
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Active Subjects</p>
          <p className="mt-1 text-xl font-semibold font-mono">
            {nonDeleted.filter((s) => !s.archived).length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Studied Today</p>
          <p className="mt-1 text-xl font-semibold font-mono">
            {formatMinutesToHours(todayMinutes)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Study Time</p>
          <p className="mt-1 text-xl font-semibold font-mono">
            {(totalMinutes / 60).toFixed(1)}h
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Topics Mastered</p>
          <p className="mt-1 text-xl font-semibold font-mono">
            {state.topics.filter((t) => t.completed).length}/{state.topics.length}
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                categoryFilter === cat
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter subjects..."
              className="pl-8 h-8 text-xs"
            />
          </div>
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
        </div>
      </div>

      {/* Subject Grid */}
      {visibleSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title={showArchived ? 'No archived subjects' : 'No subjects yet'}
          description={
            showArchived
              ? 'Subjects you archive appear here with their study analytics preserved.'
              : 'Add your first subject (e.g., DSA, Calculus, Web Engineering) to track topics and sessions.'
          }
          action={
            !showArchived && (
              <Button size="sm" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Subject
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleSubjects.map((subject) => {
            const stats = getSubjectStats(subject, state, today)
            const swatch = getColorSwatch(subject.color)
            const Icon = getLucideIcon(subject.icon)

            return (
              <Card
                key={subject.id}
                className="group flex flex-col justify-between p-5 hover:border-foreground/25 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                          swatch.softBg,
                          swatch.text,
                          swatch.border,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {subject.name}
                        </h3>
                        <Badge className="mt-1">{subject.category}</Badge>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectSubject(subject.id)}
                      aria-label={`Open ${subject.name}`}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {subject.description && (
                    <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                      {subject.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Topics ({stats.completedTopics}/{stats.totalTopics})
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {stats.progressPercentage}%
                      </span>
                    </div>
                    <ProgressBar value={stats.progressPercentage} colorHex={swatch.hex} />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span>
                      Total:{' '}
                      <strong className="font-mono text-foreground">{stats.totalHours}h</strong>
                    </span>
                    <span>
                      Target:{' '}
                      <strong className="font-mono text-foreground">
                        {subject.dailyTargetMinutes}m/d
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {subject.archived ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => archiveSubject(subject.id, false)}
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSessionSubjectId(subject.id)
                          setSessionModalOpen(true)
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Log
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectSubject(subject.id)}
                    >
                      Open
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <SubjectFormModal open={addModalOpen} onOpenChange={setAddModalOpen} />
      <StudySessionModal
        open={sessionModalOpen}
        onOpenChange={setSessionModalOpen}
        defaultSubjectId={sessionSubjectId}
      />
    </div>
  )
}
