import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ColorPicker, IconPicker } from '@/components/ui/ColorIconPicker'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { AccentColorKey, Habit, HabitFrequency, IconKey } from '@/types/atlas'
import { validatePositiveNumber, validateRequiredText } from '@/utils/validation'

interface HabitFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialHabit?: Habit | null
}

export function HabitFormModal({ open, onOpenChange, initialHabit }: HabitFormModalProps) {
  const { state, addHabit, updateHabit } = useAtlasStore()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [customCategory, setCustomCategory] = useState('')
  const [icon, setIcon] = useState<IconKey>('flame')
  const [color, setColor] = useState<AccentColorKey>('emerald')
  const [frequency, setFrequency] = useState<HabitFrequency>('daily')
  const [targetCount, setTargetCount] = useState('1')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!open) return
    if (initialHabit) {
      setName(initialHabit.name)
      setDescription(initialHabit.description)
      setCategory(initialHabit.category)
      setCustomCategory('')
      setIcon(initialHabit.icon)
      setColor(initialHabit.color)
      setFrequency(initialHabit.frequency)
      setTargetCount(String(initialHabit.targetCount))
    } else {
      setName('')
      setDescription('')
      setCategory(state.customCategories.habits[0] ?? 'Health')
      setCustomCategory('')
      setIcon('flame')
      setColor('emerald')
      setFrequency('daily')
      setTargetCount('1')
    }
    setErrors({})
  }, [open, initialHabit, state.customCategories.habits])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const resolvedCategory = category === '__custom__' ? customCategory.trim() : category
    const nextErrors: Record<string, string> = {}

    const nameErr = validateRequiredText(name, 'Habit name', 1, 70)
    if (nameErr) nextErrors.name = nameErr
    const catErr = validateRequiredText(resolvedCategory, 'Category', 1, 40)
    if (catErr) nextErrors.category = catErr
    const target = Number(targetCount)
    const targetErr = validatePositiveNumber(
      target,
      frequency === 'daily' ? 'Daily target' : 'Weekly target',
      1,
      20,
    )
    if (targetErr) nextErrors.targetCount = targetErr

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      category: resolvedCategory,
      icon,
      color,
      frequency,
      targetCount: target,
    }

    if (initialHabit) {
      updateHabit(initialHabit.id, payload)
    } else {
      addHabit(payload)
    }
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={initialHabit ? 'Edit Habit' : 'Create Habit'}
      description="Define a repeatable daily or weekly habit with streak tracking."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="hab-name">Habit Name *</Label>
          <Input
            id="hab-name"
            placeholder="e.g., Exercise 45m, Drink 2.5L water, Read 20 pages..."
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name}</p>}
        </div>

        <div>
          <Label htmlFor="hab-desc">Description</Label>
          <Textarea
            id="hab-desc"
            placeholder="Cue, routine, or why this habit matters..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="min-h-[64px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label htmlFor="hab-cat">Category *</Label>
            <Select id="hab-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {state.customCategories.habits.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="__custom__">+ Custom...</option>
            </Select>
            {category === '__custom__' && (
              <Input
                className="mt-2"
                placeholder="Category name"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
              />
            )}
            {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category}</p>}
          </div>

          <div>
            <Label htmlFor="hab-freq">Frequency</Label>
            <Select
              id="hab-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="hab-target">
              {frequency === 'daily' ? 'Daily Target' : 'Times / Week'}
            </Label>
            <Input
              id="hab-target"
              type="number"
              min={1}
              max={20}
              value={targetCount}
              onChange={(e) => setTargetCount(e.target.value)}
            />
            {errors.targetCount && (
              <p className="mt-1 text-xs text-destructive">{errors.targetCount}</p>
            )}
          </div>
        </div>

        <ColorPicker value={color} onChange={setColor} />
        <IconPicker value={icon} onChange={setIcon} />

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{initialHabit ? 'Save Changes' : 'Create Habit'}</Button>
        </div>
      </form>
    </Modal>
  )
}
