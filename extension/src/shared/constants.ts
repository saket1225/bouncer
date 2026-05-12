import type { Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  promptCount: 7,
  resetTimeMinutes: 0,
  warningIntervalPercent: 10,
  theme: 'dark',
}

export const TICK_PERIOD_MINUTES = 0.25
export const DAILY_RESET_ALARM = 'bouncer:daily-reset'
export const TICK_ALARM = 'bouncer:tick'

export const SKIPPED_PROTOCOLS = new Set([
  'chrome:',
  'chrome-extension:',
  'edge:',
  'about:',
  'file:',
  'data:',
  'view-source:',
  'devtools:',
])

export const STORAGE_KEYS = {
  sites: 'sites',
  usage: 'usage',
  warnings: 'warnings',
  settings: 'settings',
  grants: 'grants',
  active: 'active',
} as const

export const MIN_LIMIT_MINUTES = 1
export const MAX_LIMIT_MINUTES = 60
