import type { AppState, BlockedApp } from './types'

export function dateKey(date: Date, resetTimeMinutes: number): string {
  const shifted = new Date(date.getTime() - resetTimeMinutes * 60 * 1000)
  const y = shifted.getFullYear()
  const m = String(shifted.getMonth() + 1).padStart(2, '0')
  const d = String(shifted.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getUsedSeconds(state: AppState, date: string, bundleId: string): number {
  return state.usage[date]?.[bundleId] ?? 0
}

export function getRemainingSeconds(app: BlockedApp, usedSeconds: number): number {
  if (app.mode !== 'limited') return Number.POSITIVE_INFINITY
  return Math.max(0, app.dailyLimitMinutes * 60 - usedSeconds)
}

export function formatRemaining(seconds: number): string {
  if (!Number.isFinite(seconds)) return '∞'
  if (seconds <= 0) return '0:00'
  return formatHM(seconds)
}

export function formatUsed(seconds: number): string {
  return formatHM(seconds)
}

export function formatHM(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  if (m >= 60) {
    const h = Math.floor(m / 60)
    return `${h}h ${m % 60}m`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}
