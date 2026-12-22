import type { IconKey } from '@/types/atlas'
import { getLucideIcon } from '@/utils/iconMap'

export function AtlasIcon({ iconKey, className }: { iconKey: IconKey; className?: string }) {
  const Icon = getLucideIcon(iconKey)
  return <Icon className={className} />
}
