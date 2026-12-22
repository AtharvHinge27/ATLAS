import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ColorPicker, IconPicker } from '@/components/ui/ColorIconPicker'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { AccentColorKey, IconKey, Subject } from '@/types/atlas'
import { getTodayKey } from '@/utils/dateUtils'
import { validatePositiveNumber, validateRequiredText } from '@/utils/validation'

interface SubjectFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialSubject?: Subject | null
}

export function SubjectFormModal({ open, onOpenChange, initialSubject }: SubjectFormModalProps) {
  const { state, addSubject, updateSubject } = useAtlasStore()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [customCategory, setCustomCategory] = useState('')
  const [color, setColor] = useState<AccentColorKey>('blue')
  const [icon, setIcon] = useState<IconKey>('code')
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState('60')
  const [startDate, setStartDate] = useState(getTodayKey())
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    if (initialSubject) {
      setName(initialSubject.name)
      setDescription(initialSubject.description)
      setCategory(initialSubject.category)
      setCustomCategory('')
      setColor(initialSubject.color)
      setIcon(initialSubject.icon)
      setDailyTargetMinutes(String(initialSubject.dailyTargetMinutes))
      setStartDate(initialSubject.startDate)
    } else {
      setName('')
      setDescription('')
      setCategory(state.customCategories.learning[0] ?? 'Computer Science')
      setCustomCategory('')
      setColor('blue')
      setIcon('code')
      setDailyTargetMinutes('60')
      setStartDate(getTodayKey())
    }
    setErrors({})
  }, [open, initialSubject, state.customCategories.learning])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const resolvedCategory = category === '__custom__' ? customCategory.trim() : category
    const nextErrors: Record<string, string> = {}

    const nameErr = validateRequiredText(name, 'Subject name', 1, 80)
    if (nameErr) nextErrors.name = nameErr
    const catErr = validateRequiredText(resolvedCategory, 'Category', 1, 40)
    if (catErr) nextErrors.category = catErr
    const mins = Number(dailyTargetMinutes)
    const targetErr = validatePositiveNumber(mins, 'Daily target (minutes)', 5, 720)
    if (targetErr) nextErrors.dailyTargetMinutes = targetErr

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      category: resolvedCategory,
      color,
      icon,
      dailyTargetMinutes: mins,
      startDate: startDate || getTodayKey(),
    }

    if (initialSubject) {
      updateSubject(initialSubject.id, payload)
    } else {
      addSubject(payload)
    }
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={initialSubject ? 'Edit Subject' : 'Add Subject'}
      description="Create a dynamic learning track with custom targets, topics, and study logs."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="subj-name">Subject Name *</Label>
          <Input
            id="subj-name"
            placeholder="e.g., Data Structures & Algorithms, Calculus, Spanish..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
        </div>

        <div>
          <Label htmlFor="subj-desc">Description</Label>
          <Textarea
            id="subj-desc"
            placeholder="Core objectives, syllabus scope, or focus notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[68px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="subj-cat">Category *</Label>
            <Select
              id="subj-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {state.customCategories.learning.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="__custom__">+ Custom category...</option>
            </Select>
            {category === '__custom__' && (
              <Input
                className="mt-2"
                placeholder="Enter category name"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            )}
            {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category}</p>}
          </div>

          <div>
            <Label htmlFor="subj-target">Daily Target (minutes) *</Label>
            <Input
              id="subj-target"
              type="number"
              min={5}
              max={720}
              value={dailyTargetMinutes}
              onChange={(e) => setDailyTargetMinutes(e.target.value)}
            />
            {errors.dailyTargetMinutes && (
              <p className="mt-1 text-xs text-destructive">{errors.dailyTargetMinutes}</p>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="subj-start">Start Date</Label>
          <Input
            id="subj-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <ColorPicker value={color} onChange={setColor} />
        <IconPicker value={icon} onChange={setIcon} />

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{initialSubject ? 'Save Changes' : 'Create Subject'}</Button>
        </div>
      </form>
    </Modal>
  )
}
