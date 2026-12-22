import {
  BookOpen,
  Brain,
  Code2,
  Coffee,
  Compass,
  Cpu,
  Database,
  Droplets,
  Dumbbell,
  Flame,
  Globe,
  Heart,
  Layers,
  Moon,
  Music,
  PenTool,
  Sigma,
  Sparkles,
  Target,
  Terminal,
  type LucideIcon,
} from 'lucide-react'
import type { IconKey } from '@/types/atlas'

export const ICON_MAP: Record<IconKey, { icon: LucideIcon; label: string }> = {
  code: { icon: Code2, label: 'Code' },
  cpu: { icon: Cpu, label: 'AI / Systems' },
  book: { icon: BookOpen, label: 'Reading' },
  sigma: { icon: Sigma, label: 'Math' },
  database: { icon: Database, label: 'Database' },
  globe: { icon: Globe, label: 'Web' },
  brain: { icon: Brain, label: 'Mind' },
  terminal: { icon: Terminal, label: 'Terminal' },
  layers: { icon: Layers, label: 'Architecture' },
  dumbbell: { icon: Dumbbell, label: 'Fitness' },
  droplets: { icon: Droplets, label: 'Hydration' },
  moon: { icon: Moon, label: 'Sleep' },
  flame: { icon: Flame, label: 'Streak' },
  heart: { icon: Heart, label: 'Health' },
  sparkles: { icon: Sparkles, label: 'Focus' },
  compass: { icon: Compass, label: 'Explore' },
  target: { icon: Target, label: 'Target' },
  pen: { icon: PenTool, label: 'Writing' },
  music: { icon: Music, label: 'Music' },
  coffee: { icon: Coffee, label: 'Routine' },
}

export const ICON_OPTIONS = Object.entries(ICON_MAP).map(([key, value]) => ({
  key: key as IconKey,
  ...value,
}))

export function getLucideIcon(key: IconKey): LucideIcon {
  return ICON_MAP[key]?.icon ?? BookOpen
}
