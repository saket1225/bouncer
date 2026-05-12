import { formatRemaining, formatUsed } from '@/shared/usage'
import type { Site } from '@/shared/types'

export interface SiteRowProps {
  site: Site
  usedSeconds: number
  selected: boolean
  onSelect: () => void
  onToggle: () => void
  onDelete: () => void
}

export function SiteRow({ site, usedSeconds, selected, onSelect, onToggle, onDelete }: SiteRowProps) {
  const limitSeconds = site.dailyLimitMinutes * 60
  const isLimited = site.mode === 'limited'
  const pct = isLimited ? Math.min(100, Math.round((usedSeconds / limitSeconds) * 100)) : 0
  const remaining = isLimited ? Math.max(0, limitSeconds - usedSeconds) : 0

  return (
    <div
      onClick={onSelect}
      className={`group cursor-pointer p-5 border-b border-ink-600 transition-colors ${
        selected ? 'bg-ink-800' : 'hover:bg-ink-800/40'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-2 w-2 rounded-full ${
              !site.enabled ? 'bg-ink-300' : site.mode === 'blocked' ? 'bg-paper' : 'bg-paper/60'
            }`}
          />
          <div className="min-w-0">
            <div className="font-medium text-paper truncate">{site.normalizedDomain}</div>
            <div className="text-xs text-ink-200 mt-0.5 flex items-center gap-2">
              <span>{site.mode === 'blocked' ? 'Fully blocked' : `${site.dailyLimitMinutes} min / day`}</span>
              {site.category && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="uppercase tracking-[0.08em]">{site.category}</span>
                </>
              )}
              {!site.enabled && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="uppercase tracking-[0.08em]">disabled</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0">
          {isLimited && (
            <div className="hidden md:flex flex-col items-end gap-1 num">
              <div className="text-xs text-ink-200">
                {formatUsed(usedSeconds)} · {formatRemaining(remaining)} left
              </div>
              <div className="h-1 w-32 bg-ink-600 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${pct >= 100 ? 'bg-danger' : pct >= 90 ? 'bg-danger/70' : 'bg-paper'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggle()
            }}
            className={`relative h-5 w-9 rounded-full transition-colors ${
              site.enabled ? 'bg-paper' : 'bg-ink-500'
            }`}
            aria-label={site.enabled ? 'Disable' : 'Enable'}
          >
            <div
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-ink-950 transition-all ${
                site.enabled ? 'left-[18px]' : 'left-0.5'
              }`}
            />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="text-ink-200 hover:text-danger transition-colors opacity-0 group-hover:opacity-100"
            aria-label="Delete"
            title="Delete"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
