import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { Goal, GoalPriority, Milestone } from '@/types/atlas'
import { addDays, getTodayKey } from '@/utils/dateUtils'
import { validateDateRange, validateRequiredText } from '@/utils/validation'

interface GoalFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialGoal?: Goal | null
}

export function GoalFormModal({ open, onOpenChange, initialGoal }: GoalFormModalProps) {
  const { state, addGoal, updateGoal } = useAtlasStore()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Academic')
  const [customCategory, setCustomCategory] = useState('')
  const [startDate, setStartDate] = useState(getTodayKey())
  const [deadline, setDeadline] = useState(addDays(getTodayKey(), 30))
  const [priority, setPriority] = useState<GoalPriority>('medium')
  const [autoProgress, setAutoProgress] = useState(true)
  const [progress, setProgress] = useState('0')
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [newMilestone, setNewMilestone] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    if (initialGoal) {
      setTitle(initialGoal.title)
      setDescription(initialGoal.description)
      setCategory(initialGoal.category)
      setCustomCategory('')
      setStartDate(initialGoal.startDate)
      setDeadline(initialGoal.deadline)
      setPriority(initialGoal.priority)
      setAutoProgress(initialGoal.autoProgress)
      setProgress(String(initialGoal.progress))
      setMilestones(initialGoal.milestones)
    } else {
      setTitle('')
      setDescription('')
      setCategory(state.customCategories.goals[0] ?? 'Academic')
      setCustomCategory('')
      setStartDate(getTodayKey())
      setDeadline(addDays(getTodayKey(), 30))
      setPriority('medium')
      setAutoProgress(true)
      setProgress('0')
      setMilestones([])
    }
    setNewMilestone('')
    setErrors({})
  }, [open, initialGoal, state.customCategories.goals])

  const handleAddMilestone = () => {
    const trimmed = newMilestone.trim()
    if (!trimmed) return
    setMilestones((prev) => [
      ...prev,
      { id: `ms-${Date.now()}-${prev.length}`, title: trimmed, completed: false },
    ])
    setNewMilestone('')
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const resolvedCategory = category === '__custom__' ? customCategory.trim() : category
    const nextErrors: Record<string, string> = {}

    const titleErr = validateRequiredText(title, 'Goal title', 1, 100)
    if (titleErr) nextErrors.title = titleErr
    const catErr = validateRequiredText(resolvedCategory, 'Category', 1, 40)
    if (catErr) nextErrors.category = catErr
    const dateErr = validateDateRange(startDate, deadline)
    if (dateErr) nextErrors.deadline = dateErr

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const numericProgress = Math.max(0, Math.min(100, Number(progress) || 0))
    const payload = {
      title: title.trim(),
      description: description.trim(),
      category: resolvedCategory,
      startDate,
      deadline,
      priority,
      progress: numericProgress,
      autoProgress: milestones.length > 0 ? autoProgress : false,
      status: (numericProgress >= 100 ? 'completed' : 'active') as 'active' | 'completed',
      milestones,
    }

    if (initialGoal) {
      updateGoal(initialGoal.id, payload)
    } else {
      addGoal(payload)
    }
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={initialGoal ? 'Edit Goal' : 'Create Goal'}
      description="Set clear targets, deadlines, and trackable milestones."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="goal-title">Goal Title *</Label>
          <Input
            id="goal-title"
            placeholder="e.g., Master System Design, Run 10K, Save Emergency Fund..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title}</p>}
        </div>

        <div>
          <Label htmlFor="goal-desc">Description</Label>
          <Textarea
            id="goal-desc"
            placeholder="Definition of done and why this matters..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[64px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="goal-cat">Category *</Label>
            <Select id="goal-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {state.customCategories.goals.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="__custom__">+ Custom...</option>
            </Select>
            {category === '__custom__' && (
              <Input
                className="mt-2"
                placeholder="Custom category"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            )}
            {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category}</p>}
          </div>

          <div>
            <Label htmlFor="goal-prio">Priority</Label>
            <Select
              id="goal-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as GoalPriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="goal-start">Start Date</Label>
            <Input
              id="goal-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="goal-end">Deadline *</Label>
            <Input
              id="goal-end"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            {errors.deadline && <p className="mt-1 text-xs text-destructive">{errors.deadline}</p>}
          </div>
        </div>

        {/* Milestones */}
        <div className="rounded-xl border border-border p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="mb-0">Milestones ({milestones.length})</Label>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Auto-calculate progress</span>
              <Switch checked={autoProgress} onCheckedChange={setAutoProgress} />
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Add milestone step..."
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddMilestone()
                }
              }}
            />
            <Button type="button" variant="secondary" size="sm" onClick={handleAddMilestone}>
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          {milestones.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate">{ms.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMilestones((prev) => prev.filter((item) => item.id !== ms.id))
                    }
                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {(!autoProgress || milestones.length === 0) && (
            <div>
              <Label htmlFor="goal-prog">Manual Progress ({progress}%)</Label>
              <input
                id="goal-prog"
                type="range"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                className="w-full accent-accent"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{initialGoal ? 'Save Changes' : 'Create Goal'}</Button>
        </div>
      </form>
    </Modal>
  )
}
