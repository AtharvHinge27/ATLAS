import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMinutesToHours, formatShortDate } from '@/utils/dateUtils'

interface TooltipEntry {
  name?: string
  value?: number
  color?: string
  payload?: Record<string, unknown>
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string
  valueSuffix?: string
  formatMinutes?: boolean
}

export function AtlasChartTooltip({
  active,
  payload,
  label,
  valueSuffix = '',
  formatMinutes = false,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {label && <p className="mb-1 font-medium text-foreground">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, i) => {
          const val = entry.value ?? 0
          const formatted = formatMinutes
            ? formatMinutesToHours(Number(val))
            : `${val}${valueSuffix}`
          return (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color ?? '#3b82f6' }}
                />
                {entry.name}
              </span>
              <span className="font-mono font-medium text-foreground">{formatted}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function StudyBarChart({
  data,
  height = 220,
  barColor = '#3b82f6',
  dataKey = 'hours',
  unitLabel = 'Hours',
}: {
  data: { label: string; hours: number; minutes: number; shortDate?: string }[]
  height?: number
  barColor?: string
  dataKey?: 'hours' | 'minutes'
  unitLabel?: string
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--atlas-border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--atlas-muted-fg)', fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--atlas-muted-fg)', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--atlas-muted)', opacity: 0.5 }}
            content={
              <AtlasChartTooltip
                valueSuffix={dataKey === 'hours' ? 'h' : 'm'}
                formatMinutes={dataKey === 'minutes'}
              />
            }
          />
          <Bar
            dataKey={dataKey}
            name={unitLabel}
            fill={barColor}
            radius={[6, 6, 0, 0]}
            maxBarSize={38}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function SubjectDistributionPie({
  data,
  height = 210,
}: {
  data: { name: string; hours: number; minutes: number; percentage: number; color: string }[]
  height?: number
}) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-xs text-muted-foreground"
        style={{ height }}
      >
        No study sessions logged yet.
      </div>
    )
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-full sm:w-44 shrink-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="minutes"
              nameKey="name"
              innerRadius="58%"
              outerRadius="86%"
              paddingAngle={3}
              stroke="none"
            >
              {data.map((item, idx) => (
                <Cell key={idx} fill={item.color} />
              ))}
            </Pie>
            <Tooltip content={<AtlasChartTooltip formatMinutes />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full flex-1 space-y-2">
        {data.slice(0, 5).map((item) => (
          <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-foreground font-medium">{item.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0 font-mono text-muted-foreground">
              <span>{item.hours}h</span>
              <span className="w-8 text-right text-foreground">{item.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TrendAreaChart({
  data,
  dataKey,
  name,
  color = '#10b981',
  suffix = '',
  height = 220,
}: {
  data: Record<string, unknown>[]
  dataKey: string
  name: string
  color?: string
  suffix?: string
  height?: number
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.22} />
              <stop offset="95%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--atlas-border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--atlas-muted-fg)', fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--atlas-muted-fg)', fontSize: 11 }}
          />
          <Tooltip content={<AtlasChartTooltip valueSuffix={suffix} />} />
          <Area
            type="monotone"
            dataKey={dataKey}
            name={name}
            stroke={color}
            strokeWidth={2}
            fill={`url(#grad-${dataKey})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ActivityHeatmapGrid({
  cells,
}: {
  cells: {
    date: string
    studyMinutes: number
    habitCount: number
    level: 0 | 1 | 2 | 3 | 4
  }[]
}) {
  const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'bg-muted/80',
    1: 'bg-emerald-500/25',
    2: 'bg-emerald-500/45',
    3: 'bg-emerald-500/70',
    4: 'bg-emerald-500',
  }

  return (
    <div>
      <div className="grid grid-cols-13 sm:grid-cols-13 gap-1.5">
        {cells.map((cell) => (
          <div
            key={cell.date}
            title={`${formatShortDate(cell.date)}: ${formatMinutesToHours(cell.studyMinutes)} study, ${cell.habitCount} habits`}
            className={`aspect-square rounded-[4px] border border-border/40 transition-transform hover:scale-110 ${LEVEL_CLASSES[cell.level]}`}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Last {cells.length} days</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`h-2.5 w-2.5 rounded-[3px] border border-border/40 ${LEVEL_CLASSES[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  )
}
