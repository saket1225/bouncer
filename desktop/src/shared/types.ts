// Mirrors src-tauri/src/types.rs. Keep field names in sync.

export type BlockMode = 'blocked' | 'limited'

export interface BlockedApp {
  bundleId: string
  name: string
  iconDataUrl?: string
  mode: BlockMode
  dailyLimitMinutes: number
  enabled: boolean
  category?: string
  createdAt: number
}

export interface DailyUsage {
  // dateKey "YYYY-MM-DD" → bundleId → seconds used
  [date: string]: { [bundleId: string]: number }
}

export interface WarningProgress {
  // dateKey → bundleId → last threshold percent fired
  [date: string]: { [bundleId: string]: number }
}

export interface Settings {
  promptCount: number
  resetTimeMinutes: number
  warningIntervalPercent: number
  theme: 'dark'
  launchAtLogin: boolean
}

export interface ActiveContext {
  bundleId: string
  pid: number
  startedAt: number
}

export interface InstalledApp {
  bundleId: string
  name: string
  iconDataUrl?: string
  path: string
}

export interface SiteStatus {
  bundleId: string
  name: string
  mode: BlockMode
  enabled: boolean
  dailyLimitMinutes: number
  usedSeconds: number
  remainingSeconds: number
  isCurrentlyActive: boolean
}

export interface AppState {
  apps: { [bundleId: string]: BlockedApp }
  usage: DailyUsage
  warnings: WarningProgress
  settings: Settings
}

export interface OverlayPayload {
  reason: 'blocked' | 'limited' | 'expired' | 'warning' | 'warning_final'
  bundleId: string
  appName: string
  pid?: number
  iconDataUrl?: string
  usedSeconds?: number
  remainingSeconds?: number
  dailyLimitMinutes?: number
  warningPercent?: number
}
