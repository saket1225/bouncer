import { useEffect, useMemo, useState } from 'react'
import { isInternalUrl, normalize } from '@/shared/domain'
import { useCurrentTab, useStorage, useTick } from '@/shared/hooks'
import { getSites, setSites } from '@/shared/storage'
import { dateKey, formatRemaining, formatUsed, getUsedSeconds } from '@/shared/usage'
import type { Site, SiteMode } from '@/shared/types'

export function Popup() {
  const tab = useCurrentTab()
  const state = useStorage()
  useTick(1000)
  const [adding, setAdding] = useState(false)
  const [mode, setMode] = useState<SiteMode>('limited')
  const [limit, setLimit] = useState(10)
  const [saving, setSaving] = useState(false)

  const url = tab?.url ?? ''
  const internal = isInternalUrl(url)
  const domain = useMemo(() => (internal ? null : normalize(url)), [url, internal])
  const site: Site | null = domain && state ? state.sites[domain] ?? null : null
  const today = useMemo(() => dateKey(new Date(), state?.settings.resetTimeMinutes ?? 0), [state?.settings.resetTimeMinutes])
  const used = domain && state ? getUsedSeconds(state.usage, today, domain) : 0
  const remaining = site?.mode === 'limited' ? Math.max(0, site.dailyLimitMinutes * 60 - used) : 0

  const status: 'unknown' | 'untracked' | 'blocked' | 'limited' | 'expired' = useMemo(() => {
    if (!state || !tab) return 'unknown'
    if (internal || !domain) return 'unknown'
    if (!site || !site.enabled) return 'untracked'
    if (site.mode === 'blocked') return 'blocked'
    if (site.mode === 'limited' && remaining <= 0) return 'expired'
    return 'limited'
  }, [state, tab, internal, domain, site, remaining])

  useEffect(() => {
    if (!adding) {
      setMode('limited')
      setLimit(10)
    }
  }, [adding])

  const onAdd = async () => {
    if (!domain) return
    setSaving(true)
    try {
      const sites = await getSites()
      const now = Date.now()
      sites[domain] = {
        id: domain,
        rawInput: url,
        normalizedDomain: domain,
        mode,
        dailyLimitMinutes: limit,
        enabled: true,
        createdAt: now,
        updatedAt: now,
      }
      await setSites(sites)
      setAdding(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-5 space-y-5">
      <Header />

      <section className="space-y-3">
        <div className="b-label">Current site</div>
        <div className="text-paper text-base tracking-tightish truncate">
          {domain ?? (internal ? 'Internal browser page' : 'Unknown')}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {status === 'blocked' && <span className="b-chip b-chip-blocked">Fully blocked</span>}
          {status === 'limited' && (
            <>
              <span className="b-chip b-chip-limited">Limited</span>
              <span className="text-xs text-ink-200 num">
                {formatRemaining(remaining)} left · {formatUsed(used)} used
              </span>
            </>
          )}
          {status === 'expired' && <span className="b-chip b-chip-blocked">Time expired</span>}
          {status === 'untracked' && <span className="b-chip b-chip-muted">Not tracked</span>}
          {status === 'unknown' && <span className="b-chip b-chip-muted">—</span>}
        </div>

        {status === 'limited' && site?.mode === 'limited' && (
          <div className="h-1 w-full bg-ink-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-paper transition-all"
              style={{
                width: `${Math.min(100, Math.round((used / (site.dailyLimitMinutes * 60)) * 100))}%`,
              }}
            />
          </div>
        )}
      </section>

      <div className="b-divider" />

      <section>
        {adding && domain ? (
          <div className="space-y-4 animate-fade-up">
            <div className="b-label">Add {domain}</div>
            <div className="grid grid-cols-2 gap-2">
              <PopupMode
                active={mode === 'limited'}
                onClick={() => setMode('limited')}
                title="Limited"
              />
              <PopupMode
                active={mode === 'blocked'}
                onClick={() => setMode('blocked')}
                title="Blocked"
              />
            </div>
            {mode === 'limited' && (
              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <span className="b-label">Daily limit</span>
                  <span className="text-paper num">{limit} min</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="w-full accent-paper"
                />
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                className="b-btn b-btn-primary flex-1 disabled:opacity-40"
                disabled={saving}
                onClick={onAdd}
              >
                Add
              </button>
              <button className="b-btn b-btn-ghost" onClick={() => setAdding(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              className="b-btn b-btn-primary disabled:opacity-40"
              disabled={!domain || !!site}
              onClick={() => setAdding(true)}
            >
              {site ? 'Already added' : 'Add this site'}
            </button>
            <button className="b-btn b-btn-ghost" onClick={() => chrome.runtime.openOptionsPage()}>
              Dashboard
            </button>
          </div>
        )}
      </section>

      <footer className="pt-2 b-label opacity-50 leading-relaxed">
        Bouncer can't stop you from disabling it in chrome://extensions. That part's on you.
      </footer>
    </div>
  )
}

function Header() {
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-paper" />
        <span className="text-sm font-medium tracking-tightish">Bouncer</span>
      </div>
      <span className="b-label">on duty</span>
    </header>
  )
}

function PopupMode({ active, onClick, title }: { active: boolean; onClick: () => void; title: string }) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-3 rounded-ctrl border text-sm transition-all ${
        active
          ? 'border-paper bg-ink-800 text-paper'
          : 'border-ink-600 text-ink-100 hover:border-ink-300'
      }`}
    >
      {title}
    </button>
  )
}
