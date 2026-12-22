import type { ReactNode } from 'react'
import { Label } from '@/components/ui/Input'
import type { AccentColorKey, IconKey } from '@/types/atlas'
import { ACCENT_COLOR_LIST } from '@/utils/colorPalette'
import { cn } from '@/utils/cn'
import { ICON_OPTIONS } from '@/utils/iconMap'

export function ColorPicker({
  value,
  onChange,
}: {
  value: AccentColorKey
  onChange: (color: AccentColorKey) => void
}) {
  return (
    <div>
      <Label>Color</Label>
      <div className="flex flex-wrap gap-2">
        {ACCENT_COLOR_LIST.map((swatch) => {
          const active = swatch.key === value
          return (
            <button
              key={swatch.key}
              type="button"
              title={swatch.label}
              onClick={() => onChange(swatch.key)}
              className={cn(
                'h-7 w-7 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center',
                active ? 'scale-110 border-foreground' : 'border-transparent hover:scale-105',
              )}
              style={{ backgroundColor: swatch.hex }}
            >
              {active && <span className="h-2 w-2 rounded-full bg-white" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function IconPicker({
  value,
  onChange,
}: {
  value: IconKey
  onChange: (icon: IconKey) => void
}) {
  return (
    <div>
      <Label>Icon</Label>
      <div className="grid grid-cols-10 gap-1.5">
        {ICON_OPTIONS.map((opt) => {
          const Icon = opt.icon
          const active = opt.key === value
          return (
            <button
              key={opt.key}
              type="button"
              title={opt.label}
              onClick={() => onChange(opt.key)}
              className={cn(
                'flex h-8 w-full items-center justify-center rounded-lg border text-muted-foreground transition-colors cursor-pointer',
                active
                  ? 'border-foreground bg-muted text-foreground'
                  : 'border-border/60 hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
        {icon}
      </div>
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
