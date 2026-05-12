import { useEffect, useState } from 'react'
import { EXPIRED_COPY } from '@/shared/copy'
import { getSettings, getSites, getUsage } from '@/shared/storage'
import { dateKey, formatHM, formatUsed, nextResetMs } from '@/shared/usage'

export function TimeExpired({ domain }: { domain: string }) {
  const [info, setInfo] = useState<{ used: string; limit: string; reset: string; countdown: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setInterval> | null = null

    const refresh = async () => {
      const settings = await getSettings()
      const usage = await getUsage()
      const sites = await getSites()
      const site = sites[domain]
      const date = dateKey(new Date(), settings.resetTimeMinutes)
      const used = usage[date]?.[domain] ?? 0
      const limit = site ? site.dailyLimitMinutes * 60 : used
      const resetMs = nextResetMs(new Date(), settings.resetTimeMinutes)
      const diffMs = resetMs - Date.now()
      const h = Math.floor(diffMs / 3_600_000)
      const m = Math.floor((diffMs % 3_600_000) / 60_000)
      const countdown = `${h}h ${m}m`
      if (cancelled) return
      setInfo({
        used: formatUsed(used),
        limit: formatUsed(limit),
        reset: formatHM(new Date(resetMs)),
        countdown,
      })
    }

    void refresh()
    timer = setInterval(refresh, 30_000)
    return () => {
      cancelled = true
      if (timer) clearInterval(timer)
    }
  }, [domain])

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <span className="b-label">{EXPIRED_COPY.eyebrow}</span>
        <h1 className="b-h1">{domain}</h1>
        <p className="text-ink-100 text-base max-w-md">{EXPIRED_COPY.body}</p>
      </div>

      {info && (
        <div className="grid grid-cols-3 gap-px bg-ink-600 rounded-card overflow-hidden">
          <Stat label="Used today" value={info.used} />
          <Stat label="Daily limit" value={info.limit} />
          <Stat label="Resets at" value={info.reset} sub={`in ${info.countdown}`} />
        </div>
      )}

      <div className="flex items-center gap-3">
        <button className="b-btn b-btn-primary" onClick={() => history.back()}>
          Go back
        </button>
        <button
          className="b-btn b-btn-ghost"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          Open Bouncer
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-ink-900 p-5">
      <div className="b-label mb-2">{label}</div>
      <div className="text-2xl tracking-tighter2 num">{value}</div>
      {sub && <div className="mt-1 text-xs text-ink-200 num">{sub}</div>}
    </div>
  )
}
