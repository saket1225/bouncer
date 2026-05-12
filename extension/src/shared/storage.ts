import { DEFAULT_SETTINGS, STORAGE_KEYS } from './constants'
import type { ActiveContext, DailyUsage, Grants, Settings, Site, StorageShape, WarningProgress } from './types'

const DEFAULTS: StorageShape = {
  sites: {},
  usage: {},
  warnings: {},
  settings: { ...DEFAULT_SETTINGS },
  grants: {},
  active: null,
}

export async function getAll(): Promise<StorageShape> {
  const raw = (await chrome.storage.local.get(Object.values(STORAGE_KEYS))) as Partial<StorageShape>
  return {
    sites: raw.sites ?? DEFAULTS.sites,
    usage: raw.usage ?? DEFAULTS.usage,
    warnings: raw.warnings ?? DEFAULTS.warnings,
    settings: { ...DEFAULTS.settings, ...(raw.settings ?? {}) },
    grants: raw.grants ?? DEFAULTS.grants,
    active: raw.active ?? null,
  }
}

export async function getSites(): Promise<Record<string, Site>> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.sites)) as { sites?: Record<string, Site> }
  return out.sites ?? {}
}

export async function setSites(sites: Record<string, Site>): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.sites]: sites })
}

export async function getUsage(): Promise<DailyUsage> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.usage)) as { usage?: DailyUsage }
  return out.usage ?? {}
}

export async function setUsage(usage: DailyUsage): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.usage]: usage })
}

export async function getWarnings(): Promise<WarningProgress> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.warnings)) as { warnings?: WarningProgress }
  return out.warnings ?? {}
}

export async function setWarnings(warnings: WarningProgress): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.warnings]: warnings })
}

export async function getSettings(): Promise<Settings> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.settings)) as { settings?: Partial<Settings> }
  return { ...DEFAULTS.settings, ...(out.settings ?? {}) }
}

export async function setSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: settings })
}

export async function getGrants(): Promise<Grants> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.grants)) as { grants?: Grants }
  return out.grants ?? {}
}

export async function setGrants(grants: Grants): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.grants]: grants })
}

export async function getActive(): Promise<ActiveContext | null> {
  const out = (await chrome.storage.local.get(STORAGE_KEYS.active)) as { active?: ActiveContext | null }
  return out.active ?? null
}

export async function setActive(active: ActiveContext | null): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.active]: active })
}

export function onChanged(cb: (changes: Partial<StorageShape>) => void): () => void {
  const handler = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'local') return
    const out: Partial<StorageShape> = {}
    for (const key of Object.keys(changes) as (keyof StorageShape)[]) {
      ;(out as Record<string, unknown>)[key] = changes[key]?.newValue
    }
    cb(out)
  }
  chrome.storage.onChanged.addListener(handler)
  return () => chrome.storage.onChanged.removeListener(handler)
}
