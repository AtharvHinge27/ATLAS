import { useState, type ReactNode } from 'react'
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Sun,
  Target,
  Timer,
  X,
} from 'lucide-react'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import type { NavSection } from '@/types/atlas'
import { cn } from '@/utils/cn'

export interface NavItem {
  id: NavSection
  label: string
  icon: typeof LayoutDashboard
  mobilePrimary?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, mobilePrimary: true },
  { id: 'learning', label: 'Learning', icon: BookOpen, mobilePrimary: true },
  { id: 'habits', label: 'Habits', icon: CheckSquare, mobilePrimary: true },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'journal', label: 'Journal', icon: FileText },
  { id: 'timer', label: 'Focus Timer', icon: Timer, mobilePrimary: true },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function AtlasLogo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-primary text-primary-foreground">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <path d="M12 4L20 19H16.6L12 10.2L7.4 19H4L12 4Z" fill="currentColor" />
          <circle cx="12" cy="17" r="1.8" className="fill-accent" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-foreground">ATLAS</span>
          <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            Life OS
          </span>
        </div>
      )}
    </div>
  )
}

export function AppLayout({
  activeSection,
  onNavigate,
  children,
}: {
  activeSection: NavSection
  onNavigate: (section: NavSection) => void
  children: ReactNode
}) {
  const { state, toggleTheme } = useAtlasStore()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleSelect = (id: NavSection) => {
    onNavigate(id)
    setMobileMenuOpen(false)
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0]

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-border bg-card/70 backdrop-blur-sm transition-all duration-200 ease-out sticky top-0 h-screen',
          collapsed ? 'w-[70px]' : 'w-[240px]',
        )}
      >
        <div className="flex h-15 items-center justify-between px-4 border-b border-border/70">
          <AtlasLogo collapsed={collapsed} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 cursor-pointer',
                  active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                  collapsed && 'justify-center px-0',
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-accent" />
                )}
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    active ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground',
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-border/70 p-3 space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle theme"
            className={cn(
              'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer',
              collapsed && 'justify-center px-0',
            )}
          >
            {state.settings.theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!collapsed && (
              <span>{state.settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            )}
          </button>

          {!collapsed && (
            <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/60 px-3 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                {state.settings.profile.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {state.settings.profile.name}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {state.meta.mode === 'demo' ? 'Demo Workspace' : 'Local Workspace'}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/85 px-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <AtlasLogo />
          <span className="text-border">/</span>
          <span className="text-xs font-medium text-muted-foreground">{currentNav.label}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            {state.settings.theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-border bg-card p-4 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <AtlasLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const active = item.id === activeSection
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    <Icon className={cn('h-4 w-4', active && 'text-accent')} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Scrollable Content */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        <div className="mx-auto max-w-[1380px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7 animate-fade-in">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/90 backdrop-blur-md">
        <div className="grid grid-cols-5 h-15">
          {NAV_ITEMS.filter((i) => i.mobilePrimary).map((item) => {
            const Icon = item.icon
            const active = item.id === activeSection
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer',
                  active ? 'text-accent' : 'text-muted-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label === 'Focus Timer' ? 'Timer' : item.label}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer',
              !NAV_ITEMS.find((i) => i.id === activeSection)?.mobilePrimary
                ? 'text-accent'
                : 'text-muted-foreground',
            )}
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
