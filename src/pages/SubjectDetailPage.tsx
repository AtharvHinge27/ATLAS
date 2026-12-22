import { useState, type FormEvent } from 'react'
import {
  Archive,
  ArrowLeft,
  Check,
  Clock,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react'
import { StudyBarChart } from '@/components/charts/ChartPrimitives'
import { StudySessionModal } from '@/components/forms/StudySessionModal'
import { SubjectFormModal } from '@/components/forms/SubjectFormModal'
import { AtlasIcon } from '@/components/ui/AtlasIcon'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { Topic } from '@/types/atlas'
import { getDailyStudySeries, getSubjectStats, getWeeklyStudyTrends } from '@/utils/analyticsUtils'
import { getColorSwatch } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import { formatMinutesToHours, formatShortDate, getTodayKey } from '@/utils/dateUtils'

export function SubjectDetailPage({
  subjectId,
  onBack,
}: {
  subjectId: string
  onBack: () => void
}) {
  const {
    state,
    archiveSubject,
    softDeleteSubject,
    addTopic,
    updateTopic,
    toggleTopicCompleted,
    deleteTopic,
    deleteStudySession,
  } = useAtlasStore()

  const subject = state.subjects.find((s) => s.id === subjectId)
  const [editSubjectOpen, setEditSubjectOpen] = useState(false)
  const [sessionModalOpen, setSessionModalOpen] = useState(false)
  const [topicModalOpen, setTopicModalOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null)

  const [topicTitle, setTopicTitle] = useState('')
  const [topicNotes, setTopicNotes] = useState('')
  const [topicEstMinutes, setTopicEstMinutes] = useState('120')

  if (!subject) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          Back to Learning
        </Button>
        <Card className="p-8 text-center">
          <p className="text-sm text-muted-foreground">Subject not found.</p>
        </Card>
      </div>
    )
  }

  const today = getTodayKey()
  const stats = getSubjectStats(subject, state, today)
  const swatch = getColorSwatch(subject.color)

  const dailySeries = getDailyStudySeries(stats.sessions, 7, today)
  const weeklyTrends = getWeeklyStudyTrends(stats.sessions, 6, today)
  const topicMap = new Map(stats.topics.map((t) => [t.id, t]))

  const openAddTopic = () => {
    setEditingTopic(null)
    setTopicTitle('')
    setTopicNotes('')
    setTopicEstMinutes('120')
    setTopicModalOpen(true)
  }

  const openEditTopic = (topic: Topic) => {
    setEditingTopic(topic)
    setTopicTitle(topic.title)
    setTopicNotes(topic.notes)
    setTopicEstMinutes(String(topic.estimatedMinutes ?? 120))
    setTopicModalOpen(true)
  }

  const handleSaveTopic = (e: FormEvent) => {
    e.preventDefault()
    if (!topicTitle.trim()) return
    const est = Number(topicEstMinutes) || undefined
    if (editingTopic) {
      updateTopic(editingTopic.id, {
        title: topicTitle.trim(),
        notes: topicNotes.trim(),
        estimatedMinutes: est,
      })
    } else {
      addTopic({
        subjectId: subject.id,
        title: topicTitle.trim(),
        notes: topicNotes.trim(),
        completed: false,
        estimatedMinutes: est,
      })
    }
    setTopicModalOpen(false)
  }

  const handleDeleteSubject = () => {
    softDeleteSubject(subject.id)
    onBack()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" onClick={onBack} aria-label="Back to Learning">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
              swatch.softBg,
              swatch.text,
              swatch.border,
            )}
          >
            <AtlasIcon iconKey={subject.icon} className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {subject.name}
              </h1>
              <Badge>{subject.category}</Badge>
              {subject.archived && <Badge variant="warning">Archived</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {subject.description || `Started ${formatShortDate(subject.startDate)}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditSubjectOpen(true)}>
            <Edit2 className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => archiveSubject(subject.id, !subject.archived)}
          >
            <Archive className="h-3.5 w-3.5" />
            {subject.archived ? 'Restore' : 'Archive'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteSubject}
            className="text-destructive hover:text-destructive"
            title="Soft delete subject while keeping historical study analytics"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
          <Button size="sm" onClick={() => setSessionModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Log Study
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Study Hours</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono">{stats.totalHours}h</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.sessions.length} recorded sessions
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Progress</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono">{stats.progressPercentage}%</p>
          <ProgressBar
            value={stats.progressPercentage}
            colorHex={swatch.hex}
            className="mt-2"
          />
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Topic Completion</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono">
            {stats.completedTopics}/{stats.totalTopics}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Curriculum checkpoints</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Today / Weekly</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono">
            {formatMinutesToHours(stats.todayMinutes)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {formatMinutesToHours(stats.weeklyMinutes)} this week • Target{' '}
            {subject.dailyTargetMinutes}m/d
          </p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Daily Study Time (Last 7 Days)</CardTitle>
              <CardDescription>Minutes studied per day in {subject.name}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <StudyBarChart
              data={dailySeries}
              dataKey="minutes"
              unitLabel="Minutes"
              barColor={swatch.hex}
              height={200}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Weekly Trend (Last 6 Weeks)</CardTitle>
              <CardDescription>Total hours accumulated each week</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <StudyBarChart
              data={weeklyTrends}
              dataKey="hours"
              unitLabel="Hours"
              barColor={swatch.hex}
              height={200}
            />
          </CardContent>
        </Card>
      </div>

      {/* Topics & Study History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Topics */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Topics & Notes</CardTitle>
              <CardDescription>Break the subject into actionable modules</CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={openAddTopic}>
              <Plus className="h-3.5 w-3.5" />
              Add Topic
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stats.topics.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No topics added yet. Add modules to track completion percentage.
              </p>
            ) : (
              stats.topics.map((topic) => (
                <div
                  key={topic.id}
                  className={cn(
                    'rounded-xl border p-3.5 transition-colors',
                    topic.completed ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-border/70',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTopicCompleted(topic.id)}
                      className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                          topic.completed
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-border bg-background',
                        )}
                      >
                        {topic.completed && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'text-sm font-medium',
                            topic.completed
                              ? 'line-through text-muted-foreground'
                              : 'text-foreground',
                          )}
                        >
                          {topic.title}
                        </p>
                        {topic.notes && (
                          <p className="mt-1 text-xs text-muted-foreground whitespace-pre-line">
                            {topic.notes}
                          </p>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {topic.estimatedMinutes && (
                        <Badge>{formatMinutesToHours(topic.estimatedMinutes)}</Badge>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditTopic(topic)}
                        aria-label="Edit topic"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTopic(topic.id)}
                        aria-label="Delete topic"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Study History */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>Study History</CardTitle>
              <CardDescription>Logged sessions & focus blocks</CardDescription>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[420px] overflow-y-auto">
            {stats.sessions.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No study sessions recorded for this subject yet.
              </p>
            ) : (
              stats.sessions.map((session) => {
                const linkedTopic = session.topicId ? topicMap.get(session.topicId) : undefined
                return (
                  <div
                    key={session.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold font-mono text-foreground">
                          {formatMinutesToHours(session.durationMinutes)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatShortDate(session.date)}
                        </span>
                        <Badge variant={session.source === 'timer' ? 'info' : 'default'}>
                          {session.source === 'timer' ? 'Focus Timer' : 'Manual'}
                        </Badge>
                      </div>
                      {linkedTopic && (
                        <p className="mt-1 text-[11px] font-medium text-accent">
                          {linkedTopic.title}
                        </p>
                      )}
                      {session.notes && (
                        <p className="mt-1 text-xs text-muted-foreground">{session.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteStudySession(session.id)}
                      aria-label="Delete study session"
                      className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>

      <SubjectFormModal
        open={editSubjectOpen}
        onOpenChange={setEditSubjectOpen}
        initialSubject={subject}
      />

      <StudySessionModal
        open={sessionModalOpen}
        onOpenChange={setSessionModalOpen}
        defaultSubjectId={subject.id}
      />

      {/* Topic Modal */}
      <Modal
        open={topicModalOpen}
        onOpenChange={setTopicModalOpen}
        title={editingTopic ? 'Edit Topic' : 'Add Topic'}
        description={`Module inside ${subject.name}`}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <div>
            <Label htmlFor="top-title">Topic Title *</Label>
            <Input
              id="top-title"
              placeholder="e.g., Graph Traversals & Topological Sort"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="top-est">Estimated Time (minutes)</Label>
            <Input
              id="top-est"
              type="number"
              min={10}
              max={2400}
              value={topicEstMinutes}
              onChange={(e) => setTopicEstMinutes(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="top-notes">Notes</Label>
            <Textarea
              id="top-notes"
              placeholder="Key concepts, exercises, or links..."
              value={topicNotes}
              onChange={(e) => setTopicNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingTopic ? 'Save Topic' : 'Add Topic'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
