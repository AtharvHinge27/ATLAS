export type RuntimePlatform = 'tauri' | 'capacitor' | 'web'

export function detectRuntimePlatform(): RuntimePlatform {
  if (typeof window === 'undefined') return 'web'

  if ('__TAURI_INTERNALS__' in window || '__TAURI__' in window) {
    return 'tauri'
  }

  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean }
  }
  if (win.Capacitor?.isNativePlatform?.()) {
    return 'capacitor'
  }

  return 'web'
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    nav.standalone === true
  )
}
