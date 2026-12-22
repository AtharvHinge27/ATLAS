import type { AccentColorKey } from '@/types/atlas'

export interface ColorSwatch {
  key: AccentColorKey
  label: string
  hex: string
  softBg: string
  text: string
  border: string
  dot: string
}

export const ACCENT_COLORS: Record<AccentColorKey, ColorSwatch> = {
  blue: {
    key: 'blue',
    label: 'Blue',
    hex: '#3b82f6',
    softBg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/25',
    dot: 'bg-blue-500',
  },
  emerald: {
    key: 'emerald',
    label: 'Emerald',
    hex: '#10b981',
    softBg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  violet: {
    key: 'violet',
    label: 'Violet',
    hex: '#8b5cf6',
    softBg: 'bg-violet-500/10',
    text: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-500/25',
    dot: 'bg-violet-500',
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    hex: '#f59e0b',
    softBg: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/25',
    dot: 'bg-amber-500',
  },
  rose: {
    key: 'rose',
    label: 'Rose',
    hex: '#f43f5e',
    softBg: 'bg-rose-500/10',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-500/25',
    dot: 'bg-rose-500',
  },
  cyan: {
    key: 'cyan',
    label: 'Cyan',
    hex: '#06b6d4',
    softBg: 'bg-cyan-500/10',
    text: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-500/25',
    dot: 'bg-cyan-500',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo',
    hex: '#6366f1',
    softBg: 'bg-indigo-500/10',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-500/25',
    dot: 'bg-indigo-500',
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    hex: '#14b8a6',
    softBg: 'bg-teal-500/10',
    text: 'text-teal-600 dark:text-teal-400',
    border: 'border-teal-500/25',
    dot: 'bg-teal-500',
  },
  orange: {
    key: 'orange',
    label: 'Orange',
    hex: '#f97316',
    softBg: 'bg-orange-500/10',
    text: 'text-orange-600 dark:text-orange-400',
    border: 'border-orange-500/25',
    dot: 'bg-orange-500',
  },
  slate: {
    key: 'slate',
    label: 'Slate',
    hex: '#64748b',
    softBg: 'bg-slate-500/10',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-500/25',
    dot: 'bg-slate-500',
  },
}

export const ACCENT_COLOR_LIST = Object.values(ACCENT_COLORS)

export function getColorSwatch(key: AccentColorKey): ColorSwatch {
  return ACCENT_COLORS[key] ?? ACCENT_COLORS.blue
}
