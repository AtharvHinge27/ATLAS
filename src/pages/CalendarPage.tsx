import { useState, type FormEvent } from 'react'
import {
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Target,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { ColorPicker } from '@/components/ui/ColorIconPicker'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { AccentColorKey } from '@/types/atlas'
import { getColorSwatch } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import {
  addDays,
  formatLongDate,
  formatMinutesToHours,
  getMonthGridDates,
  getTodayKey,
  getWeekDates,
  parseDateKey,
  toDateKey,
} from '@/utils/dateUtils'

export function CalendarPage() {
  const { state, addCalendarEvent, deleteCalendarEvent } = useAtlasStore()
  const today = getTodayKey()

  const [viewMode, setViewMode] = useState<'month' | 'week'>('month')
  const [cursorDate, setCursorDate] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)
  const [eventModalOpen, setEventModalOpen] = useState(false)

  // Event form
  const [title, setTitle] = useState('')
  const [eventDate, setEventDate] = useState(today)
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [category, setCategory] = useState('Personal')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState<AccentColorKey>('blue')

  const cursorObj = parseDateKey(cursorDate)
  const year = cursorObj.getFullYear()
  const monthIndex = cursorObj.getMonth()
  const monthLabel = cursorObj.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const gridDates =
    viewMode === 'month'
      ? getMonthGridDates(year, monthIndex, state.settings.weekStartsOn)
      : getWeekDates(cursorDate, state.settings.weekStartsOn)

  const weekdayHeaders =
    state.settings.weekStartsOn === 1
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const navigatePrev = () => {
    if (viewMode === 'month') {
      const d = new Date(year, monthIndex - 1, 1)
      setCursorDate(toDateKey(d))
    } else {
      setCursorDate(addDays(cursorDate, -7))
    }
  }

  const navigateNext = () => {
    if (viewMode === 'month') {
      const d = new Date(year, monthIndex + 1, 1)
      setCursorDate(toDateKey(d))
    } else {
      setCursorDate(addDays(cursorDate, 7))
    }
  }

  const jumpToToday = () => {
    setCursorDate(today)
    setSelectedDate(today)
  }

  // Group records by dateKey for fast cell rendering
  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]))

  const getDayItems = (dateKey: string) => {
    const sessions = state.studySessions.filter((s) => s.date === dateKey)
    const habitsDone = state.habitLogs.filter((l) => l.date === dateKey && l.completed)
    const deadlines = state.goals.filter((g) => g.deadline === dateKey)
    const events = state.calendarEvents.filter((e) => e.date === dateKey)
    const journals = state.journalEntries.filter((j) => j.date === dateKey)
    return { sessions, habitsDone, deadlines, events, journals }
  }

  const selectedDay = getDayItems(selectedDate)

  const openAddEventForDate = (dk: string) => {
    setTitle('')
    setEventDate(dk)
    setStartTime('10:00')
    setEndTime('11:00')
    setCategory('Personal')
    setDescription('')
    setColor('blue')
    setEventModalOpen(true)
  }

  const handleSaveEvent = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addCalendarEvent({
      title: title.trim(),
      date: eventDate || selectedDate,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      category: category.trim() || 'Personal',
      description: description.trim() || undefined,
      color,
    })
    setSelectedDate(eventDate || selectedDate)
    setEventModalOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Calendar
          </h1>
          <p className="text-xs text-muted-foreground">
            Unified timeline of study sessions, habits, goal deadlines, journal notes, and events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-muted p-0.5">
            {(['month', 'week'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors',
                  viewMode === mode
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => openAddEventForDate(selectedDate)}>
            <Plus className="h-3.5 w-3.5" />
            Add Event
          </Button>
        </div>
      </div>

      {/* Main Grid + Day Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-8">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={navigatePrev} aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={navigateNext} aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <h2 className="ml-1 text-base font-semibold text-foreground">{monthLabel}</h2>
            </div>
            <Button variant="outline" size="sm" onClick={jumpToToday}>
              Today
            </Button>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-7 gap-1 mb-1">
              {weekdayHeaders.map((day) => (
                <div
                  key={day}
                  className="py-1.5 text-center text-[11px] font-medium text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {gridDates.map((dk) => {
                const d = parseDateKey(dk)
                const isCurrentMonth = d.getMonth() === monthIndex
                const isToday = dk === today
                const isSelected = dk === selectedDate
                const items = getDayItems(dk)
                const totalStudyMins = items.sessions.reduce((s, i) => s + i.durationMinutes, 0)

                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => setSelectedDate(dk)}
                    className={cn(
                      'flex flex-col justify-between rounded-xl border p-1.5 sm:p-2 text-left transition-all cursor-pointer',
                      viewMode === 'month' ? 'min-h-[76px] sm:min-h-[92px]' : 'min-h-[150px]',
                      isSelected
                        ? 'border-accent bg-accent/5 ring-1 ring-accent/40'
                        : 'border-border/60 hover:bg-muted/40',
                      viewMode === 'month' && !isCurrentMonth && 'opacity-45',
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium',
                          isToday
                            ? 'bg-accent text-accent-foreground font-semibold'
                            : 'text-foreground',
                        )}
                      >
                        {d.getDate()}
                      </span>
                      {items.habitsDone.length > 0 && (
                        <span className="text-[10px] font-mono text-emerald-500">
                          {items.habitsDone.length}✓
                        </span>
                      )}
                    </div>

                    <div className="mt-1 space-y-0.5 w-full overflow-hidden">
                      {totalStudyMins > 0 && (
                        <div className="truncate rounded bg-blue-500/15 px-1 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                          {formatMinutesToHours(totalStudyMins)} study
                        </div>
                      )}
                      {items.deadlines.slice(0, 1).map((g) => (
                        <div
                          key={g.id}
                          className="truncate rounded bg-amber-500/15 px-1 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400"
                        >
                          Due: {g.title}
                        </div>
                      ))}
                      {items.events.slice(0, 2).map((ev) => {
                        const sw = getColorSwatch(ev.color)
                        return (
                          <div
                            key={ev.id}
                            className={cn(
                              'truncate rounded px-1 py-0.5 text-[10px] font-medium',
                              sw.softBg,
                              sw.text,
                            )}
                          >
                            {ev.title}
                          </div>
                        )
                      })}
                      {items.journals.length > 0 && (
                        <div className="truncate rounded bg-violet-500/15 px-1 py-0.5 text-[10px] font-medium text-violet-600 dark:text-violet-400">
                          Journal
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Day Inspector */}
        <Card className="xl:col-span-4 h-fit">
          <CardHeader>
            <div>
              <CardTitle>{formatLongDate(selectedDate)}</CardTitle>
              <CardDescription>Everything logged or scheduled on this date</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openAddEventForDate(selectedDate)}
            >
              <Plus className="h-3.5 w-3.5" />
              Event
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Personal Events */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <CalendarIcon className="h-3.5 w-3.5 text-blue-500" />
                <span>Events ({selectedDay.events.length})</span>
              </div>
              {selectedDay.events.length === 0 ? (
                <p className="text-xs text-muted-foreground">No personal events scheduled.</p>
              ) : (
                selectedDay.events.map((ev) => {
                  const sw = getColorSwatch(ev.color)
                  return (
                    <div
                      key={ev.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-border/70 p-2.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-2 w-2 rounded-full', sw.dot)} />
                          <span className="font-medium text-foreground">{ev.title}</span>
                        </div>
                        {(ev.startTime || ev.category) && (
                          <p className="text-[11px] text-muted-foreground">
                            {ev.startTime ? `${ev.startTime}${ev.endTime ? `–${ev.endTime}` : ''} • ` : ''}
                            {ev.category}
                          </p>
                        )}
                        {ev.description && (
                          <p className="text-[11px] text-muted-foreground">{ev.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCalendarEvent(ev.id)}
                        aria-label="Delete event"
                        className="rounded p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {/* Study Sessions */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
                <span>Study Sessions ({selectedDay.sessions.length})</span>
              </div>
              {selectedDay.sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground">No study logged on this date.</p>
              ) : (
                selectedDay.sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-foreground">
                      {subjectMap.get(s.subjectId)?.name ?? 'Subject'}
                    </span>
                    <Badge variant="info">{formatMinutesToHours(s.durationMinutes)}</Badge>
                  </div>
                ))
              )}
            </div>

            {/* Habits */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>Habits Completed ({selectedDay.habitsDone.length})</span>
              </div>
              {selectedDay.habitsDone.length === 0 ? (
                <p className="text-xs text-muted-foreground">No habits checked off.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedDay.habitsDone.map((log) => {
                    const habit = state.habits.find((h) => h.id === log.habitId)
                    if (!habit) return null
                    return (
                      <Badge key={log.id} variant="success">
                        {habit.name}
                      </Badge>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Goal Deadlines & Journal */}
            {(selectedDay.deadlines.length > 0 || selectedDay.journals.length > 0) && (
              <div className="space-y-2 pt-2 border-t border-border/60">
                {selectedDay.deadlines.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs"
                  >
                    <Target className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <span className="font-medium text-foreground truncate">
                      Deadline: {g.title} ({g.progress}%)
                    </span>
                  </div>
                ))}
                {selectedDay.journals.map((j) => (
                  <div
                    key={j.id}
                    className="flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/5 px-3 py-2 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                    <span className="font-medium text-foreground truncate">{j.title}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Event Modal */}
      <Modal
        open={eventModalOpen}
        onOpenChange={setEventModalOpen}
        title="Add Personal Event"
        description="Schedule an event or milestone reminder on your ATLAS calendar."
        maxWidth="sm"
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <Label htmlFor="ev-title">Event Title *</Label>
            <Input
              id="ev-title"
              placeholder="e.g., Mock Interview, Gym Session, Exam..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label htmlFor="ev-date">Date</Label>
              <Input
                id="ev-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ev-start">Start</Label>
              <Input
                id="ev-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ev-end">End</Label>
              <Input
                id="ev-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="ev-cat">Category</Label>
            <Input
              id="ev-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ev-desc">Description</Label>
            <Textarea
              id="ev-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[64px]"
            />
          </div>
          <ColorPicker value={color} onChange={setColor} />
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => setEventModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
