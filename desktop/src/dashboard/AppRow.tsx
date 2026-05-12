import { useState } from 'react'
import type { AppState, BlockedApp, BlockMode } from '@/shared/types'
import {
  dateKey,
  formatHM,
  getRemainingSeconds,
  getUsedSeconds,
} from '@/shared/usage'
import { COPY } from '@/shared/copy'
import { MAX_LIMIT_MINUTES, MIN_LIMIT_MINUTES } from '@/shared/constants'
import { updateApp } from '@/shared/ipc'
import { DeleteConfirm } from './DeleteConfirm'
import { DisableConfirm } from './DisableConfirm'

export function AppRow({ app, state }: { app: BlockedApp; state: AppState }) {
  const [expanded, setExpanded] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [disableOpen, setDisableOpen] = useState(false)

  const today = dateKey(new Date(), state.settings.resetTimeMinutes)
  const used = getUsedSeconds(state, today, app.bundleId)
  const remaining = getRemainingSeconds(app, used)
  const percent =
    app.mode === 'limited' && app.dailyLimitMinutes > 0
      ? Math.min(100, (used / (app.dailyLimitMinutes * 60)) * 100)
      : 0

  async function setMode(mode: BlockMode) {
    await updateApp({ ...app, mode })
  }

  async function setLimit(minutes: number) {
    await updateApp({ ...app, dailyLimitMinutes: minutes })
  }

  async function toggleEnabled() {
    if (app.enabled) {
      setDisableOpen(true)
    } else {
      await updateApp({ ...app, enabled: true })
    }
  }

  return (
    <div className="b-card overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center gap-3 p-4 text-left"
        onClick={() => setExpanded(!expanded)}
      >
        {app.iconDataUrl ? (
          <img src={app.iconDataUrl} alt="" className="w-9 h-9 rounded-md" />
        ) : (
          <div className="w-9 h-9 rounded-md bg-ink-800" />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-ink-100 truncate">{app.name}</div>
          <div className="text-xs text-ink-500 truncate">{app.bundleId}</div>
        </div>
        <span
          className={
            app.mode === 'blocked' ? 'b-chip-blocked' : 'b-chip-limited'
          }
        >
          {app.mode === 'blocked'
            ? 'BLOCKED'
            : `${app.dailyLimitMinutes}m/day`}
        </span>
        {!app.enabled && <span className="b-chip-muted ml-1">OFF</span>}
      </button>

      {app.mode === 'limited' && app.enabled && (
        <div className="px-4 pb-3">
          <div className="h-1 bg-ink-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-ink-300 transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-ink-500 mt-1.5">
            <span>{formatHM(used)} used</span>
            <span>
              {Number.isFinite(remaining)
                ? `${formatHM(remaining)} left`
                : 'no limit'}
            </span>
          </div>
        </div>
      )}

      {expanded && (
        <div className="px-4 pb-4 border-t border-ink-900 pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <ModeBtn
              active={app.mode === 'blocked'}
              onClick={() => setMode('blocked')}
            >
              {COPY.modeBlockedLabel}
            </ModeBtn>
            <ModeBtn
              active={app.mode === 'limited'}
              onClick={() => setMode('limited')}
            >
              {COPY.modeLimitedLabel}
            </ModeBtn>
          </div>
          <p className="text-xs text-ink-500 leading-relaxed">
            {app.mode === 'blocked'
              ? COPY.modeBlockedHint
              : COPY.modeLimitedHint}
          </p>
          {app.mode === 'limited' && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="b-label">{COPY.dailyLimitLabel}</span>
                <span className="text-ink-100 font-medium tabular-nums">
                  {app.dailyLimitMinutes} min
                </span>
              </div>
              <input
                type="range"
                min={MIN_LIMIT_MINUTES}
                max={MAX_LIMIT_MINUTES}
                value={app.dailyLimitMinutes}
                onChange={(e) => setLimit(parseInt(e.target.value))}
                className="w-full accent-ink-100"
              />
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-ink-900">
            <label className="flex items-center gap-2 text-sm text-ink-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={app.enabled}
                onChange={toggleEnabled}
                className="accent-ink-100"
              />
              {COPY.enabledLabel}
            </label>
            <button
              className="text-danger text-sm hover:underline"
              onClick={() => setDeleteOpen(true)}
            >
              {COPY.deleteLabel}
            </button>
          </div>
        </div>
      )}

      {deleteOpen && (
        <DeleteConfirm app={app} onClose={() => setDeleteOpen(false)} />
      )}
      {disableOpen && (
        <DisableConfirm app={app} onClose={() => setDisableOpen(false)} />
      )}
    </div>
  )
}

function ModeBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
        active
          ? 'bg-ink-100 text-ink-950 border-ink-100'
          : 'bg-transparent text-ink-200 border-ink-800 hover:border-ink-700'
      }`}
    >
      {children}
    </button>
  )
}
