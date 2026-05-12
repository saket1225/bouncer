import { useEffect, useState } from 'react'
import { getSettings, getUsage, setSites, getSites } from '@/shared/storage'
import { dateKey, formatRemaining, formatUsed, getUsedSeconds } from '@/shared/usage'
import type { Site } from '@/shared/types'
import { MAX_LIMIT_MINUTES, MIN_LIMIT_MINUTES } from '@/shared/constants'

export function SiteDetail({ site, onEdit }: { site: Site; onEdit: () => void }) {
  const [usedToday, setUsedToday] = useState(0)
  const [history, setHistory] = useState<{ date: string; seconds: number }[]>([])
  const [limit, setLimit] = useState(site.dailyLimitMinutes)

  useEffect(() => {
    setLimit(site.dailyLimitMinutes)
  }, [site.dailyLimitMinutes])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const settings = await getSettings()
      const usage = await getUsage()
      const today = dateKey(new Date(), settings.resetTimeMinutes)
      const used = getUsedSeconds(usage, today, site.normalizedDomain)
      const days = 7
      const series: { date: string; seconds: number }[] = []
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const k = dateKey(d, settings.resetTimeMinutes)
        series.push({ date: k, seconds: usage[k]?.[site.normalizedDomain] ?? 0 })
      }
      if (cancelled) return
      setUsedToday(used)
      setHistory(series)
    })()
    return () => {
      cancelled = true
    }
  }, [site.normalizedDomain])

  const onLimitCommit = async (newLimit: number) => {
    const sites = await getSites()
    if (!sites[site.normalizedDomain]) return
    sites[site.normalizedDomain] = {
      ...sites[site.normalizedDomain],
      dailyLimitMinutes: newLimit,
      updatedAt: Date.now(),
    }
    await setSites(sites)
  }

  const limitSeconds = site.dailyLimitMinutes * 60
  const remaining = site.mode === 'limited' ? Math.max(0, limitSeconds - usedToday) : 0
  const max = Math.max(1, ...history.map((h) => h.seconds))

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <span className="b-label">Site</span>
          <h2 className="b-h2 mt-1">{site.normalizedDomain}</h2>
        </div>
        <button className="b-btn b-btn-ghost" onClick={onEdit}>
          Edit
        </button>
      </div>

      {site.mode === 'limited' ? (
        <>
          <div className="grid grid-cols-2 gap-px bg-ink-600 rounded-card overflow-hidden">
            <Stat label="Used today" value={formatUsed(usedToday)} />
            <Stat label="Remaining" value={formatRemaining(remaining)} />
          </div>

          <div className="b-card p-6 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="b-label">Daily limit</span>
              <span className="text-paper num">{limit} min</span>
            </div>
            <input
              type="range"
              min={MIN_LIMIT_MINUTES}
              max={MAX_LIMIT_MINUTES}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              onMouseUp={(e) => void onLimitCommit(Number((e.target as HTMLInputElement).value))}
              onTouchEnd={(e) => void onLimitCommit(Number((e.target as HTMLInputElement).value))}
              className="w-full accent-paper"
            />
          </div>

          <div className="b-card p-6">
            <div className="b-label mb-4">Last 7 days</div>
            <div className="flex items-end gap-2 h-24">
              {history.map((h, i) => {
                const heightPct = (h.seconds / max) * 100
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full h-full flex items-end">
                      <div
                        className="w-full bg-paper rounded-sm transition-all"
                        style={{ height: `${heightPct}%`, minHeight: h.seconds > 0 ? '2px' : '0px' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between text-[10px] text-ink-200 mt-2 num">
              {history.map((h, i) => (
                <span key={i}>{h.date.slice(5)}</span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="b-card p-6">
          <div className="b-label mb-2">Mode</div>
          <div className="text-paper">Fully blocked — no daily allowance.</div>
        </div>
      )}

      <div className="text-xs text-ink-200 pt-4 border-t border-ink-600">
        Added {new Date(site.createdAt).toLocaleDateString()} · Updated{' '}
        {new Date(site.updatedAt).toLocaleDateString()}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-ink-900 p-5">
      <div className="b-label mb-2">{label}</div>
      <div className="text-2xl tracking-tighter2 num">{value}</div>
    </div>
  )
}
