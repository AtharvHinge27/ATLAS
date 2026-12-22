import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import { getTodayKey } from '@/utils/dateUtils'

export function SleepLogModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { state, upsertSleepLog } = useAtlasStore()
  const [date, setDate] = useState(getTodayKey())
  const [hours, setHours] = useState('7.5')
  const [quality, setQuality] = useState<'1' | '2' | '3' | '4' | '5'>('4')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    const today = getTodayKey()
    const existing = state.sleepLogs.find((l) => l.date === today)
    setDate(today)
    setHours(existing ? String(existing.hours) : '7.5')
    setQuality(existing ? (String(existing.quality) as '1' | '2' | '3' | '4' | '5') : '4')
    setNotes(existing?.notes ?? '')
  }, [open, state.sleepLogs])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const parsedHours = Math.max(0.5, Math.min(20, Number(hours) || 7.5))
    upsertSleepLog({
      date: date || getTodayKey(),
      hours: Number(parsedHours.toFixed(1)),
      quality: Number(quality) as 1 | 2 | 3 | 4 | 5,
      notes: notes.trim() || undefined,
    })
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Log Sleep Duration"
      description="Track sleep hours and recovery quality across days."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="slp-date">Date</Label>
            <Input
              id="slp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="slp-hours">Duration (hours)</Label>
            <Input
              id="slp-hours"
              type="number"
              step="0.1"
              min={0.5}
              max={20}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="slp-quality">Sleep Quality</Label>
          <Select
            id="slp-quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value as '1' | '2' | '3' | '4' | '5')}
          >
            <option value="5">5 — Deep & Restorative</option>
            <option value="4">4 — Good</option>
            <option value="3">3 — Fair</option>
            <option value="2">2 — Fragmented</option>
            <option value="1">1 — Poor</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="slp-notes">Notes (optional)</Label>
          <Textarea
            id="slp-notes"
            placeholder="Bedtime routine, wake energy..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[64px]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">Save Sleep Log</Button>
        </div>
      </form>
    </Modal>
  )
}
