import { useEffect, useState } from 'react'
import { AtlasStoreProvider } from '@/hooks/useAtlasStore'
import { AppLayout } from '@/layouts/AppLayout'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { CalendarPage } from '@/pages/CalendarPage'
import { FocusTimerPage } from '@/pages/FocusTimerPage'
import { GoalsPage } from '@/pages/GoalsPage'
import { HabitsPage } from '@/pages/HabitsPage'
import { JournalPage } from '@/pages/JournalPage'
import { LearningPage } from '@/pages/LearningPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SubjectDetailPage } from '@/pages/SubjectDetailPage'
import type { NavSection } from '@/types/atlas'

const VALID_SECTIONS: Set<NavSection> = new Set([
  'overview',
  'learning',
  'habits',
  'goals',
  'analytics',
  'calendar',
  'journal',
  'timer',
  'settings',
])

function parseHash(): { section: NavSection; subjectId: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (!raw) return { section: 'overview', subjectId: null }
  const [first, second] = raw.split('/')
  if (VALID_SECTIONS.has(first as NavSection)) {
    return {
      section: first as NavSection,
      subjectId: first === 'learning' && second ? decodeURIComponent(second) : null,
    }
  }
  return { section: 'overview', subjectId: null }
}

function AtlasShell() {
  const initial = parseHash()
  const [section, setSection] = useState<NavSection>(initial.section)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(initial.subjectId)

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash()
      setSection(parsed.section)
      setSelectedSubjectId(parsed.subjectId)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const updateRoute = (nextSection: NavSection, subjectId: string | null = null) => {
    setSection(nextSection)
    setSelectedSubjectId(subjectId)
    const nextHash =
      nextSection === 'learning' && subjectId
        ? `#/learning/${encodeURIComponent(subjectId)}`
        : `#/${nextSection}`
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash
    }
  }

  const handleNavigate = (next: NavSection) => {
    updateRoute(next, null)
  }

  const renderPage = () => {
    switch (section) {
      case 'overview':
        return <OverviewPage onNavigate={handleNavigate} />
      case 'learning':
        return selectedSubjectId ? (
          <SubjectDetailPage
            subjectId={selectedSubjectId}
            onBack={() => updateRoute('learning', null)}
          />
        ) : (
          <LearningPage onSelectSubject={(id) => updateRoute('learning', id)} />
        )
      case 'habits':
        return <HabitsPage />
      case 'goals':
        return <GoalsPage />
      case 'analytics':
        return <AnalyticsPage />
      case 'calendar':
        return <CalendarPage />
      case 'journal':
        return <JournalPage />
      case 'timer':
        return <FocusTimerPage />
      case 'settings':
        return <SettingsPage />
    }
  }

  return (
    <AppLayout activeSection={section} onNavigate={handleNavigate}>
      {renderPage()}
    </AppLayout>
  )
}

export default function App() {
  return (
    <AtlasStoreProvider>
      <AtlasShell />
    </AtlasStoreProvider>
  )
}
