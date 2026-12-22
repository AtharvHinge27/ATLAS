import { useMemo, useState, type FormEvent } from 'react'
import { Eye, FileText, Hash, PenLine, Plus, Search, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/ColorIconPicker'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { JournalEntry, JournalMood } from '@/types/atlas'
import { cn } from '@/utils/cn'
import { formatLongDate, formatShortDate, getTodayKey } from '@/utils/dateUtils'

const MOODS: { value: JournalMood; label: string }[] = [
  { value: 'energized', label: 'Energized' },
  { value: 'focused', label: 'Focused' },
  { value: 'calm', label: 'Calm' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'tired', label: 'Tired' },
  { value: 'stressed', label: 'Stressed' },
]

function renderSafeMarkdown(markdown: string) {
  const lines = markdown.split('\n')
  return lines.map((line, idx) => {
    const trimmed = line.trim()
    if (!trimmed) return <div key={idx} className="h-2.5" />
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-sm font-semibold text-foreground mt-2">
          {trimmed.slice(4)}
        </h4>
      )
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h3 key={idx} className="text-base font-semibold text-foreground mt-3">
          {trimmed.slice(3)}
        </h3>
      )
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={idx} className="text-lg font-semibold text-foreground mt-3">
          {trimmed.slice(2)}
        </h2>
      )
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <li key={idx} className="ml-4 list-disc text-sm text-foreground/90 leading-relaxed">
          <InlineFormatted text={trimmed.slice(2)} />
        </li>
      )
    }
    if (trimmed.startsWith('> ')) {
      return (
        <blockquote
          key={idx}
          className="border-l-2 border-accent pl-3 text-sm italic text-muted-foreground"
        >
          <InlineFormatted text={trimmed.slice(2)} />
        </blockquote>
      )
    }
    return (
      <p key={idx} className="text-sm text-foreground/90 leading-relaxed">
        <InlineFormatted text={line} />
      </p>
    )
  })
}

function InlineFormatted({ text }: { text: string }) {
  // Split **bold** and `code` segments safely without dangerouslySetInnerHTML
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={i} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          )
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
            >
              {part.slice(1, -1)}
            </code>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

export function JournalPage() {
  const { state, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useAtlasStore()
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(
    state.journalEntries[0]?.id ?? null,
  )
  const [isComposing, setIsComposing] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)

  // Editor fields
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(getTodayKey())
  const [content, setContent] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [mood, setMood] = useState<JournalMood | ''>('focused')

  const sortedEntries = useMemo(
    () =>
      [...state.journalEntries].sort((a, b) =>
        b.date !== a.date
          ? b.date.localeCompare(a.date)
          : b.updatedAt.localeCompare(a.updatedAt),
      ),
    [state.journalEntries],
  )

  const allTags = useMemo(() => {
    const set = new Set<string>()
    for (const e of sortedEntries) {
      for (const t of e.tags) set.add(t)
    }
    return Array.from(set)
  }, [sortedEntries])

  const filteredEntries = sortedEntries.filter((entry) => {
    if (tagFilter && !entry.tags.includes(tagFilter)) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const matches =
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        entry.tags.some((t) => t.toLowerCase().includes(q))
      if (!matches) return false
    }
    return true
  })

  const activeEntry: JournalEntry | undefined = sortedEntries.find((e) => e.id === selectedId)

  const startNewEntry = () => {
    setSelectedId(null)
    setIsComposing(true)
    setPreviewMode(false)
    setTitle('')
    setDate(getTodayKey())
    setContent('')
    setTagsInput('')
    setMood('focused')
  }

  const openEntryForEdit = (entry: JournalEntry) => {
    setSelectedId(entry.id)
    setIsComposing(true)
    setPreviewMode(false)
    setTitle(entry.title)
    setDate(entry.date)
    setContent(entry.content)
    setTagsInput(entry.tags.join(', '))
    setMood(entry.mood ?? '')
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() && !content.trim()) return

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean)

    if (selectedId && activeEntry) {
      updateJournalEntry(selectedId, {
        title: title.trim() || 'Untitled Reflection',
        date: date || getTodayKey(),
        content: content.trim(),
        tags,
        mood: mood || undefined,
      })
    } else {
      const created = addJournalEntry({
        title: title.trim() || 'Untitled Reflection',
        date: date || getTodayKey(),
        content: content.trim(),
        tags,
        mood: mood || undefined,
      })
      setSelectedId(created.id)
    }
    setIsComposing(false)
  }

  const handleDelete = (id: string) => {
    deleteJournalEntry(id)
    if (selectedId === id) {
      const next = sortedEntries.find((e) => e.id !== id)
      setSelectedId(next?.id ?? null)
      setIsComposing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Journal
          </h1>
          <p className="text-xs text-muted-foreground">
            Minimal daily reflection with Markdown formatting, mood tracking, and searchable tags.
          </p>
        </div>
        <Button size="sm" onClick={startNewEntry}>
          <Plus className="h-3.5 w-3.5" />
          New Entry
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sidebar: Search, Tags & Historical Entries */}
        <Card className="lg:col-span-4 p-4 space-y-4 h-fit">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries or tags..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTagFilter(null)}
                className={cn(
                  'rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer',
                  tagFilter === null
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter((prev) => (prev === tag ? null : tag))}
                  className={cn(
                    'inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer',
                    tagFilter === tag
                      ? 'bg-accent text-accent-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Hash className="h-2.5 w-2.5" />
                  {tag}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No matching entries.
              </p>
            ) : (
              filteredEntries.map((entry) => {
                const active = entry.id === selectedId && !isComposing
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(entry.id)
                      setIsComposing(false)
                    }}
                    className={cn(
                      'w-full rounded-xl border p-3 text-left transition-colors cursor-pointer',
                      active
                        ? 'border-accent bg-accent/5'
                        : 'border-border/70 hover:bg-muted/40',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span>{formatShortDate(entry.date)}</span>
                      {entry.mood && <Badge>{entry.mood}</Badge>}
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-foreground">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {entry.content}
                    </p>
                  </button>
                )
              })
            )}
          </div>
        </Card>

        {/* Main Reader / Editor */}
        <div className="lg:col-span-8">
          {isComposing ? (
            <Card className="p-5 sm:p-6">
              <form onSubmit={handleSave} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                  <h2 className="text-base font-semibold text-foreground">
                    {selectedId ? 'Edit Journal Entry' : 'New Journal Entry'}
                  </h2>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant={previewMode ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setPreviewMode((p) => !p)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {previewMode ? 'Edit' : 'Preview'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <Label htmlFor="jrn-title">Title</Label>
                    <Input
                      id="jrn-title"
                      placeholder="Headline for today's reflection..."
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="jrn-date">Date</Label>
                    <Input
                      id="jrn-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label>Mood (optional)</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {MOODS.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() =>
                          setMood((prev) => (prev === m.value ? '' : m.value))
                        }
                        className={cn(
                          'rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                          mood === m.value
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {previewMode ? (
                  <div className="min-h-[220px] rounded-xl border border-border bg-background p-4 space-y-1.5">
                    {content.trim() ? (
                      renderSafeMarkdown(content)
                    ) : (
                      <p className="text-xs text-muted-foreground">Nothing to preview yet.</p>
                    )}
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="jrn-content">
                      Entry (supports Markdown: # heading, **bold**, `code`, - bullets, &gt; quote)
                    </Label>
                    <Textarea
                      id="jrn-content"
                      placeholder="Write freely about wins, blockers, lessons, or clarity..."
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="min-h-[220px] font-sans leading-relaxed"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="jrn-tags">Tags (comma-separated)</Label>
                  <Input
                    id="jrn-tags"
                    placeholder="focus, deep-work, gratitude"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <Button type="button" variant="ghost" onClick={() => setIsComposing(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Entry</Button>
                </div>
              </form>
            </Card>
          ) : activeEntry ? (
            <Card className="p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatLongDate(activeEntry.date)}</span>
                    {activeEntry.mood && <Badge variant="info">{activeEntry.mood}</Badge>}
                  </div>
                  <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">
                    {activeEntry.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEntryForEdit(activeEntry)}
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(activeEntry.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">{renderSafeMarkdown(activeEntry.content)}</div>

              {activeEntry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-border/60">
                  {activeEntry.tags.map((tag) => (
                    <Badge key={tag}>#{tag}</Badge>
                  ))}
                </div>
              )}
            </Card>
          ) : (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="Start your daily journal"
              description="Capture reflections, lessons learned, and daily clarity in clean Markdown."
              action={
                <Button size="sm" onClick={startNewEntry}>
                  <Plus className="h-3.5 w-3.5" />
                  Write First Entry
                </Button>
              }
            />
          )}
        </div>
      </div>
    </div>
  )
}
