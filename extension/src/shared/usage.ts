import { getSettings, getUsage, getWarnings, setUsage, setWarnings } from './storage'
import type { DailyUsage, Site, WarningProgress } from './types'

export function dateKey(d: Date = new Date(), resetTimeMinutes = 0): string {
  const shifted = new Date(d.getTime() - resetTimeMinutes * 60_000)
  const y = shifted.getFullYear()
  const m = String(shifted.getMonth() + 1).padStart(2, '0')
  const day = String(shifted.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function nextResetMs(now: Date = new Date(), resetTimeMinutes = 0): number {
  const next = new Date(now)
  next.setHours(0, 0, 0, 0)
  next.setMinutes(next.getMinutes() + resetTimeMinutes)
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1)
  }
  return next.getTime()
}

export function formatRemaining(seconds: number): string {
  if (seconds <= 0) return '0m'
  const totalMinutes = Math.ceil(seconds / 60)
  if (totalMinutes < 60) return `${totalMinutes}m`
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function formatUsed(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`
  const totalMinutes = Math.floor(seconds / 60)
  if (totalMinutes < 60) {
    const s = Math.floor(seconds % 60)
    return s > 0 ? `${totalMinutes}m ${s}s` : `${totalMinutes}m`
  }
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function formatHM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

export function getUsedSeconds(usage: DailyUsage, date: string, domain: string): number {
  return usage[date]?.[domain] ?? 0
}

export function getRemainingSeconds(site: Site, usedSeconds: number): number {
  if (site.mode !== 'limited') return Number.POSITIVE_INFINITY
  return Math.max(0, site.dailyLimitMinutes * 60 - usedSeconds)
}

export async function incrementUsage(domain: string, deltaSeconds: number): Promise<{ usage: DailyUsage; date: string; used: number }> {
  if (deltaSeconds <= 0) {
    const usage = await getUsage()
    const settings = await getSettings()
    const date = dateKey(new Date(), settings.resetTimeMinutes)
    return { usage, date, used: getUsedSeconds(usage, date, domain) }
  }
  const settings = await getSettings()
  const date = dateKey(new Date(), settings.resetTimeMinutes)
  const usage = await getUsage()
  const day = { ...(usage[date] ?? {}) }
  day[domain] = (day[domain] ?? 0) + deltaSeconds
  const next: DailyUsage = { ...usage, [date]: day }
  await setUsage(next)
  return { usage: next, date, used: day[domain] }
}

export async function getWarningProgress(date: string, domain: string): Promise<number> {
  const w = await getWarnings()
  return w[date]?.[domain] ?? 0
}

export async function setWarningProgress(date: string, domain: string, percent: number): Promise<void> {
  const w = await getWarnings()
  const day: WarningProgress[string] = { ...(w[date] ?? {}) }
  day[domain] = percent
  await setWarnings({ ...w, [date]: day })
}
