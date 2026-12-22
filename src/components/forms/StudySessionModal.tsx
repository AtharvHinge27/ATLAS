import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import { getTodayKey } from '@/utils/dateUtils'
import { validatePositiveNumber } from '@/utils/validation'

interface StudySessionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultSubjectId?: string
}

export function StudySessionModal({
  open,
  onOpenChange,
  defaultSubjectId,
}: StudySessionModalProps) {
  const { state, addStudySession } = useAtlasStore()
  const activeSubjects = state.subjects.filter((s) => !s.archived && !s.deletedAt)

  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('45')
  const [date, setDate] = useState(getTodayKey())
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setSubjectId(defaultSubjectId || activeSubjects[0]?.id || '')
    setTopicId('')
    setDurationMinutes('45')
    setDate(getTodayKey())
    setNotes('')
    setError(null)
  }, [open, defaultSubjectId, activeSubjects.length])

  const subjectTopics = state.topics.filter((t) => t.subjectId === subjectId)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!subjectId) {
      setError('Please select a subject first (create one in Learning if none exist).')
      return
    }
    const mins = Number(durationMinutes)
    const numErr = validatePositiveNumber(mins, 'Duration', 1, 960)
    if (numErr) {
      setError(numErr)
      return
    }

    addStudySession({
      subjectId,
      topicId: topicId || undefined,
      durationMinutes: mins,
      date: date || getTodayKey(),
      notes: notes.trim(),
      source: 'manual',
    })
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Record Study Session"
      description="Log focused study time directly to your learning analytics and calendar."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="ss-subj">Subject *</Label>
          <Select
            id="ss-subj"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value)
              setTopicId('')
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
            <Label htmlFor="ss-topic">Topic (optional)</Label>
            <Select
              id="ss-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
            >
              <option value="">General study</option>
              {subjectTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} {t.completed ? '✓' : ''}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="ss-dur">Duration (minutes) *</Label>
            <Input
              id="ss-dur"
              type="number"
              min={1}
              max={960}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="ss-date">Date *</Label>
            <Input
              id="ss-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="ss-notes">Session Notes</Label>
          <Textarea
            id="ss-notes"
            placeholder="What did you cover, solve, or summarize?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[70px]"
          />
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={activeSubjects.length === 0}>
            Save Session
          </Button>
        </div>
      </form>
    </Modal>
  )
}
