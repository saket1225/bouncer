export type SiteMode = 'blocked' | 'limited'

export interface Site {
  id: string
  rawInput: string
  normalizedDomain: string
  mode: SiteMode
  dailyLimitMinutes: number
  enabled: boolean
  category?: string
  createdAt: number
  updatedAt: number
}

export type DailyUsage = {
  [date: string]: {
    [normalizedDomain: string]: number
  }
}

export type WarningProgress = {
  [date: string]: {
    [normalizedDomain: string]: number
  }
}

export interface Settings {
  promptCount: number
  resetTimeMinutes: number
  warningIntervalPercent: number
  theme: 'light' | 'dark' | 'system'
}

export interface Grant {
  domain: string
  grantedAt: number
}

export type Grants = {
  [tabId: number]: Grant
}

export interface ActiveContext {
  tabId: number
  windowId: number
  domain: string | null
  startedAt: number
}

export interface StorageShape {
  sites: Record<string, Site>
  usage: DailyUsage
  warnings: WarningProgress
  settings: Settings
  grants: Grants
  active: ActiveContext | null
}

export type BlockReason = 'blocked' | 'expired' | 'confirm'

export type Message =
  | { type: 'ping' }
  | { type: 'grant'; tabId: number; domain: string; target: string }
  | { type: 'cancel'; tabId: number }
  | { type: 'getCurrentSite'; tabId: number }
  | { type: 'siteStatus'; site: Site | null; usedSeconds: number; remainingSeconds: number; isBlocked: boolean }
  | { type: 'addCurrentSite'; mode: SiteMode; dailyLimitMinutes: number }
  | { type: 'visibility'; visible: boolean }
  | { type: 'heartbeat' }
  | { type: 'warning:show'; tier: 'interval' | 'final'; percent: number; usedSeconds: number; remainingSeconds: number; limitSeconds: number; domain: string }
  | { type: 'warning:dismiss'; continue: boolean; domain: string; tabId: number }
  | { type: 'storageChanged' }
