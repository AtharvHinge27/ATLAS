import { useEffect, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  ArchiveRestore,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  WifiOff,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Dialog'
import { Input, Label, Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Progress'
import { useAtlasStore } from '@/hooks/useAtlasStore'
import { isStandalonePwa } from '@/services/storage/platform'
import {
  exportAtlasJson,
  exportStudySessionsCsv,
  parseImportedBackup,
  summarizeAtlasState,
  syncWithBackend,
  type ParsedBackupResult,
} from '@/services/storageService'
import type { DashboardWidgetId } from '@/types/atlas'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function SettingsPage() {
  const {
    state,
    storageBackendLabel,
    backups,
    toggleTheme,
    updateSettings,
    toggleWidgetVisibility,
    loadDemoDataset,
    clearAllToFresh,
    replaceState,
    createManualBackup,
    restoreFromSnapshot,
    removeBackupSnapshot,
  } = useAtlasStore()

  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<string | null>(null)
  const [pendingImport, setPendingImport] = useState<ParsedBackupResult | null>(null)
  const [pendingSnapshotId, setPendingSnapshotId] = useState<string | null>(null)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const currentSummary = summarizeAtlasState(state)
  const standalone = isStandalonePwa()

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportJson = () => {
    const json = exportAtlasJson(state)
    downloadFile(
      json,
      `atlas-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    )
    setErrorMessage(null)
    setStatusMessage('Exported full ATLAS JSON backup.')
  }

  const handleExportCsv = () => {
    const csv = exportStudySessionsCsv(state)
    downloadFile(
      csv,
      `atlas-study-sessions-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv',
    )
    setErrorMessage(null)
    setStatusMessage('Exported study sessions CSV.')
  }

  const handleSelectBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const parsed = parseImportedBackup(text)
    e.target.value = ''
    if (!parsed) {
      setStatusMessage(null)
      setErrorMessage('Invalid backup JSON file. Expected an ATLAS backup with subjects, habits, and goals.')
      return
    }
    setErrorMessage(null)
    setPendingImport(parsed)
  }

  const handleConfirmImport = async () => {
    if (!pendingImport) return
    await replaceState(pendingImport.state)
    setPendingImport(null)
    setStatusMessage('Restored workspace from JSON backup (previous state saved to Restore Points).')
  }

  const handleConfirmSnapshotRestore = async () => {
    if (!pendingSnapshotId) return
    const ok = await restoreFromSnapshot(pendingSnapshotId)
    setPendingSnapshotId(null)
    if (ok) {
      setStatusMessage('Restored previous local backup snapshot.')
    } else {
      setErrorMessage('Could not locate selected restore point.')
    }
  }

  const handleConfirmClear = async () => {
    await clearAllToFresh()
    setConfirmClearOpen(false)
    setStatusMessage('Cleared all records for a clean personal workspace (previous data saved to Restore Points).')
  }

  const handleInstallPwa = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'accepted') {
      setStatusMessage('ATLAS has been installed on your device.')
      setInstallPrompt(null)
    }
  }

  const handleTestSync = async () => {
    setSyncStatus('Checking optional sync endpoint...')
    const result = await syncWithBackend(state.settings.apiBaseUrl, state)
    setSyncStatus(result.message)
  }

  const pendingSnapshot = backups.find((b) => b.id === pendingSnapshotId)

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            Settings
          </h1>
          <p className="text-xs text-muted-foreground">
            Local-first storage engine, appearance, dashboard widgets, Pomodoro defaults, and backups.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline ? 'Ready Offline' : (
              <>
                <WifiOff className="h-3 w-3" />
                Offline Mode
              </>
            )}
          </Badge>
          {standalone && <Badge variant="info">Installed App</Badge>}
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="underline cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="underline cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {/* Local-First Storage & Install Status */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Local-First Database &amp; Device Installation</CardTitle>
            <CardDescription>
              Each installation maintains an isolated local database with zero external server dependency.
            </CardDescription>
          </div>
          <Badge variant="info">
            <HardDrive className="h-3 w-3" />
            {storageBackendLabel}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>
              All subjects, habits, goals, journal entries, and analytics stay private on this device.
            </span>
          </div>
          {installPrompt && (
            <Button size="sm" onClick={handleInstallPwa}>
              <Smartphone className="h-3.5 w-3.5" />
              Install ATLAS App
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Theme & Profile */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Switch between precision Dark and Light themes</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
              <div className="flex items-center gap-2.5">
                {state.settings.theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-accent" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">Dark Mode</p>
                  <p className="text-xs text-muted-foreground">
                    Current: {state.settings.theme === 'dark' ? 'Dark' : 'Light'}
                  </p>
                </div>
              </div>
              <Switch
                checked={state.settings.theme === 'dark'}
                onCheckedChange={toggleTheme}
              />
            </div>

            <div>
              <Label htmlFor="set-weekstart">Calendar Week Starts On</Label>
              <Select
                id="set-weekstart"
                value={String(state.settings.weekStartsOn)}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    weekStartsOn: Number(e.target.value) as 0 | 1,
                  }))
                }
              >
                <option value="1">Monday</option>
                <option value="0">Sunday</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profile &amp; Daily Targets</CardTitle>
              <CardDescription>Personalize greetings and baseline targets</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="prof-name">Display Name</Label>
              <Input
                id="prof-name"
                value={state.settings.profile.name}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, name: e.target.value },
                  }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="prof-study">Daily Study Goal (min)</Label>
                <Input
                  id="prof-study"
                  type="number"
                  min={15}
                  max={720}
                  value={state.settings.profile.dailyStudyTargetMinutes}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        dailyStudyTargetMinutes: Math.max(15, Number(e.target.value) || 120),
                      },
                    }))
                  }
                />
              </div>
              <div>
                <Label htmlFor="prof-sleep">Sleep Target (hours)</Label>
                <Input
                  id="prof-sleep"
                  type="number"
                  step="0.5"
                  min={4}
                  max={12}
                  value={state.settings.profile.sleepTargetHours}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        sleepTargetHours: Math.max(4, Number(e.target.value) || 8),
                      },
                    }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dashboard Customization */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Overview Dashboard Widgets</CardTitle>
            <CardDescription>Toggle which cards appear on your Overview Bento Grid</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(state.settings.widgets) as DashboardWidgetId[]).map((id) => {
            const w = state.settings.widgets[id]
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{w.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{w.description}</p>
                </div>
                <Switch
                  checked={w.visible}
                  onCheckedChange={() => toggleWidgetVisibility(id)}
                />
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Focus Timer Preferences */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Focus Timer Preferences</CardTitle>
            <CardDescription>Default Pomodoro durations and automatic study logging</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="pom-focus">Focus (min)</Label>
              <Input
                id="pom-focus"
                type="number"
                min={5}
                max={120}
                value={state.settings.pomodoro.focusMinutes}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    pomodoro: {
                      ...prev.pomodoro,
                      focusMinutes: Math.max(5, Number(e.target.value) || 25),
                    },
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="pom-short">Short Break (min)</Label>
              <Input
                id="pom-short"
                type="number"
                min={1}
                max={30}
                value={state.settings.pomodoro.shortBreakMinutes}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    pomodoro: {
                      ...prev.pomodoro,
                      shortBreakMinutes: Math.max(1, Number(e.target.value) || 5),
                    },
                  }))
                }
              />
            </div>
            <div>
              <Label htmlFor="pom-long">Long Break (min)</Label>
              <Input
                id="pom-long"
                type="number"
                min={5}
                max={60}
                value={state.settings.pomodoro.longBreakMinutes}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    pomodoro: {
                      ...prev.pomodoro,
                      longBreakMinutes: Math.max(5, Number(e.target.value) || 15),
                    },
                  }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
              <div>
                <p className="text-sm font-medium text-foreground">Auto-record study sessions</p>
                <p className="text-xs text-muted-foreground">Log finished focus blocks to Learning</p>
              </div>
              <Switch
                checked={state.settings.pomodoro.autoRecordSession}
                onCheckedChange={(checked) =>
                  updateSettings((prev) => ({
                    ...prev,
                    pomodoro: { ...prev.pomodoro, autoRecordSession: checked },
                  }))
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
              <div>
                <p className="text-sm font-medium text-foreground">Completion Sound</p>
                <p className="text-xs text-muted-foreground">Play subtle chime when timer ends</p>
              </div>
              <Switch
                checked={state.settings.pomodoro.soundEnabled}
                onCheckedChange={(checked) =>
                  updateSettings((prev) => ({
                    ...prev,
                    pomodoro: { ...prev.pomodoro, soundEnabled: checked },
                  }))
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Export, Backup & Restore */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Data Backup, Restore &amp; Export</CardTitle>
            <CardDescription>
              Export portable JSON/CSV files, restore validated backups, or roll back to local snapshots.
            </CardDescription>
          </div>
          <Badge variant={state.meta.mode === 'demo' ? 'warning' : 'success'}>
            {state.meta.mode === 'demo' ? 'Demo Data Active' : 'Personal Data Active'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExportJson}>
              <Download className="h-3.5 w-3.5" />
              Export JSON Backup
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export Study CSV
            </Button>
            <label className="inline-flex items-center gap-2 rounded-lg border border-border px-3.5 h-8 text-xs font-medium text-foreground hover:bg-muted cursor-pointer transition-colors">
              <Upload className="h-3.5 w-3.5" />
              Import Backup JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleSelectBackupFile}
                className="sr-only"
              />
            </label>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await createManualBackup()
                setStatusMessage('Saved a local restore point snapshot.')
              }}
            >
              <ArchiveRestore className="h-3.5 w-3.5" />
              Save Restore Point
            </Button>
          </div>

          {/* Previous Local Backups / Restore Points */}
          <div className="rounded-xl border border-border/70 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">
                Previous Local Backups ({backups.length})
              </p>
              <span className="text-[11px] text-muted-foreground">
                Auto-created before restores or resets
              </span>
            </div>
            {backups.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No local snapshots saved yet. Click &ldquo;Save Restore Point&rdquo; to create one.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {backups.map((bak) => (
                  <div
                    key={bak.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/60 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{bak.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(bak.createdAt).toLocaleString()} • {bak.summary.subjects} subjects,{' '}
                        {bak.summary.habits} habits, {bak.summary.goals} goals,{' '}
                        {bak.summary.studySessions} sessions
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPendingSnapshotId(bak.id)}
                      >
                        Restore
                      </Button>
                      <button
                        type="button"
                        onClick={() => removeBackupSnapshot(bak.id)}
                        aria-label="Delete snapshot"
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground">
              Switch between realistic sample data or start with a completely clean personal slate.
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  loadDemoDataset()
                  setStatusMessage('Loaded realistic demo dataset.')
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Load Demo Data
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Start Fresh (Clear All)
              </Button>
            </div>
          </div>

          {/* Optional Self-Hosted Sync Endpoint */}
          <div className="pt-3 border-t border-border/70 space-y-2">
            <Label htmlFor="api-url">Optional Self-Hosted Sync Endpoint (Not Required)</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="api-url"
                value={state.settings.apiBaseUrl}
                onChange={(e) =>
                  updateSettings((prev) => ({ ...prev, apiBaseUrl: e.target.value }))
                }
                placeholder="http://localhost:8000/api/v1"
              />
              <Button variant="outline" size="md" onClick={handleTestSync}>
                <Database className="h-3.5 w-3.5" />
                Test Sync
              </Button>
            </div>
            {syncStatus && <p className="text-xs text-muted-foreground">{syncStatus}</p>}
          </div>
        </CardContent>
      </Card>

      {/* Confirm JSON Import Overwrite Modal */}
      <Modal
        open={Boolean(pendingImport)}
        onOpenChange={(open) => {
          if (!open) setPendingImport(null)
        }}
        title="Confirm Backup Restore"
        description="Importing this JSON file will replace your current workspace. Your existing records will be saved as a local Restore Point first."
        maxWidth="sm"
      >
        {pendingImport && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border p-3 space-y-1">
                <p className="font-semibold text-foreground">Current Workspace</p>
                <p className="text-muted-foreground">{currentSummary.subjects} subjects</p>
                <p className="text-muted-foreground">{currentSummary.habits} habits</p>
                <p className="text-muted-foreground">{currentSummary.goals} goals</p>
                <p className="text-muted-foreground">{currentSummary.studySessions} study sessions</p>
              </div>
              <div className="rounded-xl border border-accent/40 bg-accent/5 p-3 space-y-1">
                <p className="font-semibold text-foreground">Imported Backup</p>
                <p className="text-muted-foreground">{pendingImport.summary.subjects} subjects</p>
                <p className="text-muted-foreground">{pendingImport.summary.habits} habits</p>
                <p className="text-muted-foreground">{pendingImport.summary.goals} goals</p>
                <p className="text-muted-foreground">{pendingImport.summary.studySessions} study sessions</p>
              </div>
            </div>
            {pendingImport.exportedAt && (
              <p className="text-muted-foreground">
                Backup exported: {new Date(pendingImport.exportedAt).toLocaleString()}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="ghost" onClick={() => setPendingImport(null)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmImport}>Confirm &amp; Overwrite</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Restore Point Modal */}
      <Modal
        open={Boolean(pendingSnapshot)}
        onOpenChange={(open) => {
          if (!open) setPendingSnapshotId(null)
        }}
        title="Restore Previous Snapshot?"
        description="This will replace your current workspace with the selected snapshot. A snapshot of your current data will be preserved automatically."
        maxWidth="sm"
      >
        {pendingSnapshot && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-border p-3 space-y-1">
              <p className="font-semibold text-foreground">{pendingSnapshot.label}</p>
              <p className="text-muted-foreground">
                Saved {new Date(pendingSnapshot.createdAt).toLocaleString()}
              </p>
              <p className="text-muted-foreground">
                {pendingSnapshot.summary.subjects} subjects • {pendingSnapshot.summary.habits} habits •{' '}
                {pendingSnapshot.summary.goals} goals • {pendingSnapshot.summary.studySessions} sessions
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="ghost" onClick={() => setPendingSnapshotId(null)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmSnapshotRestore}>Restore Snapshot</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Clear All Modal */}
      <Modal
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Start Fresh?"
        description="This clears all subjects, habits, goals, journal entries, and study logs. Your current state will be saved in Previous Local Backups first."
        maxWidth="sm"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setConfirmClearOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirmClear}>
            Clear Everything
          </Button>
        </div>
      </Modal>
    </div>
  )
}
