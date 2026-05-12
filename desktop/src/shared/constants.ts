import type { Settings } from './types'

export const DEFAULT_SETTINGS: Settings = {
  promptCount: 7,
  resetTimeMinutes: 0,
  warningIntervalPercent: 10,
  theme: 'dark',
  launchAtLogin: false,
}

export const MIN_LIMIT_MINUTES = 1
export const MAX_LIMIT_MINUTES = 60
export const DISABLE_COOLDOWN_SECONDS = 10

export const HONEST_LIMITATIONS = [
  "Bouncer can be quit from Activity Monitor or killall — only kernel extensions could prevent that, and Apple dropped them.",
  "Apps blocked here aren't blocked in the browser. Pair Bouncer with the Chrome extension for web versions.",
  'When you launch a blocked app from Spotlight or Launchpad, it briefly flashes before the gate appears.',
  "Bouncer terminates blocked apps gracefully — if the app has unsaved work, macOS may show its standard save prompt.",
  'For most reliable detection, Bouncer asks for the Accessibility permission, but it works without it.',
]

export const TIPS = [
  'Use “fully blocked” for apps you want zero relationship with right now.',
  'Use “time limited” for apps you want to keep around but on a leash.',
  'Daily reset defaults to local midnight — change it under Settings.',
]
