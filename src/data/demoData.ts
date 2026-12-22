import type { AtlasState, UserSettings } from '@/types/atlas'
import { addDays, getTodayKey } from '@/utils/dateUtils'

export function createDefaultSettings(): UserSettings {
  return {
    theme: 'dark',
    profile: {
      name: 'Atharv',
      tagline: 'Building consistency across engineering, health & focus.',
      dailyStudyTargetMinutes: 180,
      sleepTargetHours: 8,
    },
    widgets: {
      welcome: {
        visible: true,
        label: 'Welcome Banner',
        description: 'Time-aware greeting, date, and quick actions',
      },
      stats: {
        visible: true,
        label: 'Key Metrics',
        description: 'Study hours, habits, streak, active goals, and sleep',
      },
      productivityChart: {
        visible: true,
        label: 'Productivity Chart',
        description: 'Weekly daily breakdown of study hours',
      },
      learningDistribution: {
        visible: true,
        label: 'Learning Distribution',
        description: 'Study time share across subjects',
      },
      todayHabits: {
        visible: true,
        label: "Today's Habits",
        description: 'Interactive habit checklist and completion progress',
      },
      activeGoals: {
        visible: true,
        label: 'Active Goals',
        description: 'Progress bars and upcoming deadlines',
      },
      recentActivity: {
        visible: true,
        label: 'Recent Activity',
        description: 'Latest study sessions, habits, and goal updates',
      },
    },
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      autoRecordSession: true,
      soundEnabled: true,
    },
    weekStartsOn: 1,
    apiBaseUrl: 'http://localhost:8000/api/v1',
  }
}

export function createEmptyState(theme: 'dark' | 'light' = 'dark'): AtlasState {
  const settings = createDefaultSettings()
  settings.theme = theme
  settings.profile.name = 'Explorer'
  settings.profile.tagline = 'Personal Life Operating System'

  return {
    meta: {
      mode: 'user',
      lastUpdatedAt: new Date().toISOString(),
      version: 1,
    },
    settings,
    subjects: [],
    topics: [],
    studySessions: [],
    habits: [],
    habitLogs: [],
    goals: [],
    sleepLogs: [],
    journalEntries: [],
    calendarEvents: [],
    focusSessions: [],
    customCategories: {
      learning: ['Computer Science', 'Mathematics', 'Engineering', 'Languages', 'Design'],
      habits: ['Health', 'Mindfulness', 'Productivity', 'Fitness', 'Learning'],
      goals: ['Academic', 'Career', 'Personal', 'Fitness', 'Financial'],
    },
  }
}

export function createDemoState(): AtlasState {
  const today = getTodayKey()
  const now = new Date()
  const isoAt = (daysAgo: number, hour = 10, minute = 0) => {
    const d = new Date(now)
    d.setDate(d.getDate() - daysAgo)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString()
  }

  const subjects = [
    {
      id: 'demo-subj-dsa',
      name: 'Data Structures & Algorithms',
      description: 'Graphs, dynamic programming, trees, and competitive problem solving.',
      category: 'Computer Science',
      color: 'blue' as const,
      icon: 'code' as const,
      dailyTargetMinutes: 90,
      startDate: addDays(today, -35),
      archived: false,
      createdAt: isoAt(35),
    },
    {
      id: 'demo-subj-aiml',
      name: 'Applied AI & Machine Learning',
      description: 'Neural architectures, transformers, optimization, and PyTorch workflows.',
      category: 'Computer Science',
      color: 'violet' as const,
      icon: 'cpu' as const,
      dailyTargetMinutes: 60,
      startDate: addDays(today, -28),
      archived: false,
      createdAt: isoAt(28),
    },
    {
      id: 'demo-subj-web',
      name: 'Full-Stack Web Engineering',
      description: 'React architecture, TypeScript patterns, FastAPI backends, and state sync.',
      category: 'Engineering',
      color: 'emerald' as const,
      icon: 'globe' as const,
      dailyTargetMinutes: 60,
      startDate: addDays(today, -21),
      archived: false,
      createdAt: isoAt(21),
    },
    {
      id: 'demo-subj-math',
      name: 'Linear Algebra & Calculus',
      description: 'Eigenvalues, multivariable gradients, and probability foundations.',
      category: 'Mathematics',
      color: 'amber' as const,
      icon: 'sigma' as const,
      dailyTargetMinutes: 45,
      startDate: addDays(today, -18),
      archived: false,
      createdAt: isoAt(18),
    },
  ]

  const topics = [
    {
      id: 'demo-top-1',
      subjectId: 'demo-subj-dsa',
      title: 'Sliding Window & Two Pointers',
      notes: 'Completed 15 core problems including variable window templates.',
      completed: true,
      completedAt: isoAt(12),
      estimatedMinutes: 180,
      createdAt: isoAt(30),
    },
    {
      id: 'demo-top-2',
      subjectId: 'demo-subj-dsa',
      title: 'Trees, Tries & Segment Trees',
      notes: 'Reviewed LCA binary lifting and lazy propagation.',
      completed: true,
      completedAt: isoAt(5),
      estimatedMinutes: 240,
      createdAt: isoAt(22),
    },
    {
      id: 'demo-top-3',
      subjectId: 'demo-subj-dsa',
      title: 'Dynamic Programming on DAGs & Bitmasks',
      notes: 'Working through state compression patterns.',
      completed: false,
      estimatedMinutes: 300,
      createdAt: isoAt(10),
    },
    {
      id: 'demo-top-4',
      subjectId: 'demo-subj-aiml',
      title: 'Backpropagation & Autograd Internals',
      notes: 'Built a scalar micro-autograd engine from scratch.',
      completed: true,
      completedAt: isoAt(10),
      estimatedMinutes: 150,
      createdAt: isoAt(25),
    },
    {
      id: 'demo-top-5',
      subjectId: 'demo-subj-aiml',
      title: 'Multi-Head Self-Attention',
      notes: 'Implement scaled dot-product attention with causal masking.',
      completed: false,
      estimatedMinutes: 210,
      createdAt: isoAt(7),
    },
    {
      id: 'demo-top-6',
      subjectId: 'demo-subj-web',
      title: 'Accessible Dialogs & Keyboard Navigation',
      notes: 'Focus traps, ARIA roles, and responsive drawer gestures.',
      completed: true,
      completedAt: isoAt(3),
      estimatedMinutes: 120,
      createdAt: isoAt(15),
    },
    {
      id: 'demo-top-7',
      subjectId: 'demo-subj-web',
      title: 'Offline-First Sync Queue Architecture',
      notes: 'Designing optimistic updates with FastAPI reconciliation.',
      completed: false,
      estimatedMinutes: 180,
      createdAt: isoAt(4),
    },
    {
      id: 'demo-top-8',
      subjectId: 'demo-subj-math',
      title: 'Singular Value Decomposition (SVD)',
      notes: 'Geometric intuition and low-rank matrix approximation.',
      completed: true,
      completedAt: isoAt(6),
      estimatedMinutes: 140,
      createdAt: isoAt(16),
    },
  ]

  const studySessions = [
    { id: 'demo-ss-1', subjectId: 'demo-subj-dsa', topicId: 'demo-top-3', durationMinutes: 75, date: today, timestamp: isoAt(0, 9, 15), notes: 'Solved 3 bitmask DP problems cleanly.', source: 'timer' as const },
    { id: 'demo-ss-2', subjectId: 'demo-subj-web', topicId: 'demo-top-7', durationMinutes: 50, date: today, timestamp: isoAt(0, 10, 40), notes: 'Drafted local-first persistence layer.', source: 'manual' as const },
    { id: 'demo-ss-3', subjectId: 'demo-subj-aiml', topicId: 'demo-top-5', durationMinutes: 90, date: addDays(today, -1), timestamp: isoAt(1, 18, 20), notes: 'Implemented attention head projections in PyTorch.', source: 'timer' as const },
    { id: 'demo-ss-4', subjectId: 'demo-subj-dsa', topicId: 'demo-top-3', durationMinutes: 60, date: addDays(today, -1), timestamp: isoAt(1, 11, 0), notes: 'Reviewed shortest path in weighted DAGs.', source: 'manual' as const },
    { id: 'demo-ss-5', subjectId: 'demo-subj-math', topicId: 'demo-top-8', durationMinutes: 55, date: addDays(today, -2), timestamp: isoAt(2, 16, 15), notes: 'SVD PCA derivation notes.', source: 'manual' as const },
    { id: 'demo-ss-6', subjectId: 'demo-subj-web', topicId: 'demo-top-6', durationMinutes: 80, date: addDays(today, -2), timestamp: isoAt(2, 20, 0), notes: 'Refactored responsive navigation primitives.', source: 'timer' as const },
    { id: 'demo-ss-7', subjectId: 'demo-subj-dsa', topicId: 'demo-top-2', durationMinutes: 110, date: addDays(today, -3), timestamp: isoAt(3, 14, 30), notes: 'Segment tree range update drills.', source: 'timer' as const },
    { id: 'demo-ss-8', subjectId: 'demo-subj-aiml', topicId: 'demo-top-4', durationMinutes: 65, date: addDays(today, -4), timestamp: isoAt(4, 19, 10), notes: 'Gradient flow sanity checks.', source: 'manual' as const },
    { id: 'demo-ss-9', subjectId: 'demo-subj-math', durationMinutes: 45, date: addDays(today, -5), timestamp: isoAt(5, 10, 0), notes: 'Jacobian matrix exercises.', source: 'manual' as const },
    { id: 'demo-ss-10', subjectId: 'demo-subj-dsa', durationMinutes: 85, date: addDays(today, -6), timestamp: isoAt(6, 15, 0), notes: 'Weekly timed mock contest.', source: 'timer' as const },
    { id: 'demo-ss-11', subjectId: 'demo-subj-aiml', durationMinutes: 70, date: addDays(today, -8), timestamp: isoAt(8, 17, 0), notes: 'LayerNorm vs RMSNorm comparison.', source: 'manual' as const },
    { id: 'demo-ss-12', subjectId: 'demo-subj-web', durationMinutes: 95, date: addDays(today, -10), timestamp: isoAt(10, 11, 30), notes: 'Design token system & typography scale.', source: 'timer' as const },
    { id: 'demo-ss-13', subjectId: 'demo-subj-dsa', durationMinutes: 60, date: addDays(today, -12), timestamp: isoAt(12, 9, 45), notes: 'Monotonic stack drills.', source: 'manual' as const },
  ]

  const habits = [
    {
      id: 'demo-hab-1',
      name: 'Strength & Mobility Training',
      description: '45 minutes resistance workout or zone-2 run.',
      category: 'Fitness',
      icon: 'dumbbell' as const,
      color: 'emerald' as const,
      frequency: 'daily' as const,
      targetCount: 1,
      archived: false,
      createdAt: isoAt(30),
    },
    {
      id: 'demo-hab-2',
      name: 'Deep Work Coding Block',
      description: 'At least 60 minutes of uninterrupted engineering without phone.',
      category: 'Productivity',
      icon: 'terminal' as const,
      color: 'blue' as const,
      frequency: 'daily' as const,
      targetCount: 1,
      archived: false,
      createdAt: isoAt(30),
    },
    {
      id: 'demo-hab-3',
      name: 'Hydrate 2.5L Water',
      description: 'Consistent hydration across morning and afternoon sessions.',
      category: 'Health',
      icon: 'droplets' as const,
      color: 'cyan' as const,
      frequency: 'daily' as const,
      targetCount: 1,
      archived: false,
      createdAt: isoAt(25),
    },
    {
      id: 'demo-hab-4',
      name: 'Evening Reading (25 pages)',
      description: 'Non-fiction, systems engineering, or literature before sleep.',
      category: 'Learning',
      icon: 'book' as const,
      color: 'amber' as const,
      frequency: 'daily' as const,
      targetCount: 1,
      archived: false,
      createdAt: isoAt(20),
    },
    {
      id: 'demo-hab-5',
      name: 'Mindfulness / Breathwork',
      description: '10 minutes morning clarity reset.',
      category: 'Mindfulness',
      icon: 'sparkles' as const,
      color: 'violet' as const,
      frequency: 'daily' as const,
      targetCount: 1,
      archived: false,
      createdAt: isoAt(18),
    },
  ]

  const habitLogs = []
  let logSeq = 1
  for (let d = 0; d < 21; d++) {
    const dateKey = addDays(today, -d)
    for (let hIdx = 0; hIdx < habits.length; hIdx++) {
      // Realistic completion pattern: today has 3/5 done so user can toggle remaining ones!
      const shouldComplete =
        d === 0
          ? hIdx < 3
          : (d + hIdx) % 5 !== 0
      if (shouldComplete) {
        habitLogs.push({
          id: `demo-hl-${logSeq++}`,
          habitId: habits[hIdx].id,
          date: dateKey,
          completed: true,
          count: 1,
          completedAt: isoAt(d, 8 + hIdx, 15),
        })
      }
    }
  }

  const goals = [
    {
      id: 'demo-goal-1',
      title: 'Complete 150 Curated DSA Problems',
      description: 'Master core patterns across graphs, trees, DP, and greedy algorithms.',
      category: 'Academic',
      startDate: addDays(today, -30),
      deadline: addDays(today, 18),
      priority: 'high' as const,
      progress: 67,
      autoProgress: true,
      status: 'active' as const,
      milestones: [
        { id: 'm1', title: 'Arrays, Hashing & Two Pointers (40/40)', completed: true, completedAt: isoAt(18) },
        { id: 'm2', title: 'Trees, Graphs & Shortest Paths (50/50)', completed: true, completedAt: isoAt(6) },
        { id: 'm3', title: 'Dynamic Programming & Bitmasks (10/60)', completed: false },
      ],
      createdAt: isoAt(30),
      updatedAt: isoAt(1),
    },
    {
      id: 'demo-goal-2',
      title: 'Ship Personal Portfolio & ATLAS v1',
      description: 'Design, build, and deploy a fast responsive productivity suite.',
      category: 'Career',
      startDate: addDays(today, -14),
      deadline: addDays(today, 6),
      priority: 'critical' as const,
      progress: 75,
      autoProgress: true,
      status: 'active' as const,
      milestones: [
        { id: 'm4', title: 'Design Bento Grid system & tokens', completed: true, completedAt: isoAt(8) },
        { id: 'm5', title: 'Build Learning & Habits modules', completed: true, completedAt: isoAt(3) },
        { id: 'm6', title: 'Analytics charts & mobile layout polish', completed: true, completedAt: isoAt(1) },
        { id: 'm7', title: 'Connect FastAPI & SQLite sync', completed: false },
      ],
      createdAt: isoAt(14),
      updatedAt: isoAt(0, 9, 30),
    },
    {
      id: 'demo-goal-3',
      title: 'Run a Sub-24 Minute 5K',
      description: 'Build aerobic base with 3 structured runs and strength conditioning weekly.',
      category: 'Fitness',
      startDate: addDays(today, -25),
      deadline: addDays(today, 32),
      priority: 'medium' as const,
      progress: 50,
      autoProgress: true,
      status: 'active' as const,
      milestones: [
        { id: 'm8', title: 'Complete 4 weeks of consistent 3x/week running', completed: true, completedAt: isoAt(4) },
        { id: 'm9', title: 'Hit 25:00 benchmark 5K time trial', completed: false },
      ],
      createdAt: isoAt(25),
      updatedAt: isoAt(4),
    },
  ]

  const sleepPattern = [7.8, 7.2, 8.1, 6.9, 7.5, 8.4, 7.6, 7.1, 7.9, 8.0, 6.8, 7.4, 8.2, 7.7]
  const sleepLogs = sleepPattern.map((hours, idx) => ({
    id: `demo-sleep-${idx}`,
    date: addDays(today, -idx),
    hours,
    quality: (hours >= 7.8 ? 5 : hours >= 7.2 ? 4 : 3) as 1 | 2 | 3 | 4 | 5,
    notes: hours >= 8 ? 'Restorative deep sleep' : undefined,
  }))

  const journalEntries = [
    {
      id: 'demo-j-1',
      date: today,
      title: 'Morning Systems Check & Deep Focus Plan',
      content:
        'Started the day with a clear 75-minute DSA focus block.\n\n**Key wins:**\n- Transitioned bitmask DP state transitions cleanly\n- Kept phone out of reach during morning session\n\n**Next focus:**\n- Prototype the offline queue schema before evening workout.',
      tags: ['focus', 'engineering', 'reflection'],
      mood: 'focused' as const,
      createdAt: isoAt(0, 8, 45),
      updatedAt: isoAt(0, 8, 45),
    },
    {
      id: 'demo-j-2',
      date: addDays(today, -2),
      title: 'Attention & Simplicity Notes',
      content:
        'Removing visual noise from my workspace immediately improved session continuity. Keeping weekly targets realistic (3h deep work/day) prevents burnout and keeps streaks durable.',
      tags: ['minimalism', 'habits'],
      mood: 'calm' as const,
      createdAt: isoAt(2, 21, 15),
      updatedAt: isoAt(2, 21, 15),
    },
    {
      id: 'demo-j-3',
      date: addDays(today, -5),
      title: 'Mid-Week Review',
      content:
        'Sleep dropped to 6.8h on Wednesday and focus felt noticeably slower. Prioritizing wind-down at 10:30 PM for the rest of the week.',
      tags: ['sleep', 'health', 'review'],
      mood: 'tired' as const,
      createdAt: isoAt(5, 20, 30),
      updatedAt: isoAt(5, 20, 30),
    },
  ]

  const calendarEvents = [
    {
      id: 'demo-ce-1',
      title: 'Systems Architecture Review',
      date: today,
      startTime: '17:00',
      endTime: '18:00',
      category: 'Engineering',
      description: 'Review modular store and FastAPI schema alignment.',
      color: 'blue' as const,
    },
    {
      id: 'demo-ce-2',
      title: '5K Tempo Run',
      date: addDays(today, 2),
      startTime: '07:00',
      endTime: '07:45',
      category: 'Fitness',
      description: 'Track negative splits on final 2km.',
      color: 'emerald' as const,
    },
    {
      id: 'demo-ce-3',
      title: 'ML Paper Reading Group',
      date: addDays(today, 4),
      startTime: '19:00',
      endTime: '20:15',
      category: 'Academic',
      description: 'FlashAttention & KV-cache optimization walkthrough.',
      color: 'violet' as const,
    },
  ]

  const focusSessions = [
    {
      id: 'demo-fs-1',
      mode: 'focus' as const,
      durationMinutes: 25,
      subjectId: 'demo-subj-dsa',
      topicId: 'demo-top-3',
      date: today,
      completedAt: isoAt(0, 9, 15),
      notes: 'Bitmask DP recurrence practice',
    },
    {
      id: 'demo-fs-2',
      mode: 'focus' as const,
      durationMinutes: 50,
      subjectId: 'demo-subj-dsa',
      topicId: 'demo-top-3',
      date: today,
      completedAt: isoAt(0, 10, 5),
      notes: 'Implemented & verified test cases',
    },
  ]

  return {
    meta: {
      mode: 'demo',
      seededAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      version: 1,
    },
    settings: createDefaultSettings(),
    subjects,
    topics,
    studySessions,
    habits,
    habitLogs,
    goals,
    sleepLogs,
    journalEntries,
    calendarEvents,
    focusSessions,
    customCategories: {
      learning: ['Computer Science', 'Mathematics', 'Engineering', 'Languages', 'Design'],
      habits: ['Health', 'Mindfulness', 'Productivity', 'Fitness', 'Learning'],
      goals: ['Academic', 'Career', 'Personal', 'Fitness', 'Financial'],
    },
  }
}
