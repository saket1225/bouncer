import type { AppState, Settings } from '@/shared/types'
import { COPY } from '@/shared/copy'
import { HONEST_LIMITATIONS } from '@/shared/constants'
import { setLaunchAtLogin, updateSettings } from '@/shared/ipc'

export function SettingsTab({ state }: { state: AppState }) {
  async function patch(p: Partial<Settings>) {
    await updateSettings({ ...state.settings, ...p })
  }

  async function toggleLaunch(value: boolean) {
    await setLaunchAtLogin(value)
    await patch({ launchAtLogin: value })
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      <h2 className="b-h2">{COPY.settingsTitle}</h2>

      <div className="b-card p-5 space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="b-label">{COPY.settingsWarningPercent}</span>
            <span className="text-ink-100 font-medium tabular-nums">
              {state.settings.warningIntervalPercent}%
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={50}
            step={5}
            value={state.settings.warningIntervalPercent}
            onChange={(e) =>
              patch({ warningIntervalPercent: parseInt(e.target.value) })
            }
            className="w-full accent-ink-100"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="b-label">{COPY.settingsResetTime}</span>
            <span className="text-ink-100 font-medium tabular-nums">
              {hhmm(state.settings.resetTimeMinutes)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1439}
            step={30}
            value={state.settings.resetTimeMinutes}
            onChange={(e) =>
              patch({ resetTimeMinutes: parseInt(e.target.value) })
            }
            className="w-full accent-ink-100"
          />
        </div>
        <label className="flex items-center justify-between pt-2 border-t border-ink-900 cursor-pointer select-none">
          <span className="b-label">{COPY.settingsLaunchLogin}</span>
          <input
            type="checkbox"
            checked={state.settings.launchAtLogin}
            onChange={(e) => toggleLaunch(e.target.checked)}
            className="accent-ink-100"
          />
        </label>
      </div>

      <div className="b-card p-5">
        <h3 className="b-h3 mb-3">{COPY.limitationsTitle}</h3>
        <ul className="space-y-2 text-sm text-ink-400">
          {HONEST_LIMITATIONS.map((line) => (
            <li key={line} className="flex gap-2">
              <span className="text-ink-600 select-none">—</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function hhmm(minutesAfterMidnight: number) {
  const h = Math.floor(minutesAfterMidnight / 60)
  const m = minutesAfterMidnight % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
