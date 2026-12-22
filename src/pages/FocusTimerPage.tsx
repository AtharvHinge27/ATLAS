import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Pause, Play, RotateCcw, Timer as TimerIcon } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input, Label, Select } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { TimerMode } from '@/types/atlas'
import { cn } from '@/utils/cn'
import { formatMinutesToHours, formatRelativeTimestamp, getTodayKey } from '@/utils/dateUtils'

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(587.33, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.45)
  } catch {
    // Ignore audio context restrictions
  }
}

export function FocusTimerPage() {
  const { state, recordFocusSession } = useAtlasStore()
  const activeSubjects = state.subjects.filter((s) => !s.archived && !s.deletedAt)

  const [mode, setMode] = useState<TimerMode>('focus')
  const [customMinutes, setCustomMinutes] = useState(40)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    activeSubjects[0]?.id ?? '',
  )
  const [selectedTopicId, setSelectedTopicId] = useState<string>('')
  const [sessionNotes, setSessionNotes] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const [lastCompletedBanner, setLastCompletedBanner] = useState<string | null>(null)

  const effectiveSubjectId = activeSubjects.some((s) => s.id === selectedSubjectId)
    ? selectedSubjectId
    : (activeSubjects[0]?.id ?? '')

  const getDurationMinutes = (targetMode: TimerMode): number => {
    if (targetMode === 'focus') return state.settings.pomodoro.focusMinutes
    if (targetMode === 'short_break') return state.settings.pomodoro.shortBreakMinutes
    if (targetMode === 'long_break') return state.settings.pomodoro.longBreakMinutes
    return Math.max(1, Math.min(180, customMinutes || 25))
  }

  const totalSeconds = getDurationMinutes(mode) * 60
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const completedRef = useRef(false)

  const handleModeSwitch = (nextMode: TimerMode) => {
    setIsRunning(false)
    completedRef.current = false
    setMode(nextMode)
    setSecondsLeft(getDurationMinutes(nextMode) * 60)
  }

  const completeSession = (elapsedMinutes: number) => {
    if (completedRef.current) return
    completedRef.current = true
    setIsRunning(false)

    if (state.settings.pomodoro.soundEnabled) {
      playCompletionChime()
    }

    const mins = Math.max(1, elapsedMinutes)
    const shouldAutoLog =
      state.settings.pomodoro.autoRecordSession &&
      (mode === 'focus' || mode === 'custom') &&
      Boolean(effectiveSubjectId)

    recordFocusSession(
      {
        mode,
        durationMinutes: mins,
        subjectId: mode === 'focus' || mode === 'custom' ? effectiveSubjectId || undefined : undefined,
        topicId: selectedTopicId || undefined,
        date: getTodayKey(),
        notes: sessionNotes.trim() || undefined,
      },
      shouldAutoLog,
    )

    const subjName = activeSubjects.find((s) => s.id === effectiveSubjectId)?.name
    setLastCompletedBanner(
      shouldAutoLog && subjName
        ? `Recorded ${mins}m focus session to ${subjName}.`
        : `Completed ${mins}m ${mode.replace('_', ' ')} block.`,
    )
    setSessionNotes('')
    setSecondsLeft(getDurationMinutes(mode) * 60)
  }

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          completeSession(getDurationMinutes(mode))
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isRunning, mode, selectedSubjectId, selectedTopicId, sessionNotes])

  const handleReset = () => {
    setIsRunning(false)
    completedRef.current = false
    setSecondsLeft(getDurationMinutes(mode) * 60)
  }

  const handleFinishEarly = () => {
    const elapsedSeconds = Math.max(60, totalSeconds - secondsLeft)
    const elapsedMins = Math.max(1, Math.round(elapsedSeconds / 60))
    completeSession(elapsedMins)
  }

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0')
  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0

  // SVG Ring geometry
  const radius = 104
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (progress / 100) * circumference

  const subjectTopics = state.topics.filter((t) => t.subjectId === effectiveSubjectId)
  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          Focus Timer
        </h1>
        <p className="text-xs text-muted-foreground">
          Pomodoro & custom deep-work blocks that automatically log to your selected subject.
        </p>
      </div>

      {lastCompletedBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastCompletedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastCompletedBanner(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Timer Card */}
        <Card className="lg:col-span-7 p-6 flex flex-col items-center justify-between space-y-6">
          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-muted p-1">
            {(
              [
                { id: 'focus', label: `Focus (${state.settings.pomodoro.focusMinutes}m)` },
                { id: 'short_break', label: `Short Break (${state.settings.pomodoro.shortBreakMinutes}m)` },
                { id: 'long_break', label: `Long Break (${state.settings.pomodoro.longBreakMinutes}m)` },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSwitch(tab.id)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  mode === tab.id
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode === 'custom' && (
            <div className="flex items-center gap-2">
              <Label htmlFor="custom-mins" className="mb-0">
                Minutes:
              </Label>
              <Input
                id="custom-mins"
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                disabled={isRunning}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(180, Number(e.target.value) || 1))
                  setCustomMinutes(val)
                  setSecondsLeft(val * 60)
                }}
                className="w-20 h-8 text-center font-mono"
              />
            </div>
          )}

          {/* Circular Progress Ring */}
          <div className="relative flex items-center justify-center">
            <svg width="248" height="248" className="-rotate-90">
              <circle
                cx="124"
                cy="124"
                r={radius}
                fill="none"
                stroke="var(--atlas-muted)"
                strokeWidth="8"
              />
              <circle
                cx="124"
                cy="124"
                r={radius}
                fill="none"
                stroke={mode === 'focus' || mode === 'custom' ? 'var(--atlas-accent)' : '#10b981'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-500 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                {mode.replace('_', ' ')}
              </span>
              <span className="mt-1 text-5xl font-semibold tracking-tight font-mono tabular-nums text-foreground">
                {minsDisplay}:{secsDisplay}
              </span>
              {(mode === 'focus' || mode === 'custom') && effectiveSubjectId && (
                <span className="mt-2 max-w-[160px] truncate text-xs text-accent font-medium">
                  {subjectMap.get(effectiveSubjectId)?.name}
                </span>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              size="lg"
              onClick={() => {
                completedRef.current = false
                setIsRunning((r) => !r)
              }}
              className="min-w-[132px]"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start
                </>
              )}
            </Button>
            <Button variant="outline" size="lg" onClick={handleReset} aria-label="Reset timer">
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            {secondsLeft < totalSeconds && (
              <Button variant="secondary" size="lg" onClick={handleFinishEarly}>
                Complete &amp; Log
              </Button>
            )}
          </div>
        </Card>

        {/* Subject Binding & History */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-3">
            <CardTitle>Session Target</CardTitle>
            <CardDescription>
              Completed focus blocks automatically record to your chosen subject.
            </CardDescription>

            <div>
              <Label htmlFor="ft-subj">Subject</Label>
              <Select
                id="ft-subj"
                value={effectiveSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value)
                  setSelectedTopicId('')
                }}
              >
                {activeSubjects.length === 0 && <option value="">No active subjects</option>}
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            {subjectTopics.length > 0 && (
              <div>
                <Label htmlFor="ft-topic">Topic (optional)</Label>
                <Select
                  id="ft-topic"
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                >
                  <option value="">General focus</option>
                  {subjectTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="ft-notes">Intention / Notes</Label>
              <Input
                id="ft-notes"
                placeholder="What will you finish in this block?"
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
              />
            </div>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Session History</CardTitle>
                <CardDescription>Completed Pomodoro & custom blocks</CardDescription>
              </div>
              <TimerIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 max-h-[280px] overflow-y-auto">
              {state.focusSessions.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Complete your first focus block to see history here.
                </p>
              ) : (
                state.focusSessions.slice(0, 12).map((fs) => {
                  const subj = fs.subjectId ? subjectMap.get(fs.subjectId) : undefined
                  return (
                    <div
                      key={fs.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-foreground">
                            {formatMinutesToHours(fs.durationMinutes)}
                          </span>
                          <Badge variant={fs.mode === 'focus' || fs.mode === 'custom' ? 'info' : 'success'}>
                            {fs.mode.replace('_', ' ')}
                          </Badge>
                        </div>
                        {subj && (
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {subj.name}
                            {fs.notes ? ` — ${fs.notes}` : ''}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTimestamp(fs.completedAt)}
                      </span>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
