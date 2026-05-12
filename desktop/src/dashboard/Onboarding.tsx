import { useState } from 'react'
import { COPY } from '@/shared/copy'
import { HONEST_LIMITATIONS } from '@/shared/constants'
import {
  markOnboardingDone,
  setLaunchAtLogin,
  updateSettings,
} from '@/shared/ipc'
import { useAppState } from '@/shared/hooks'

export function Onboarding({ onDone }: { onDone: () => void }) {
  const state = useAppState()
  const [pending, setPending] = useState(false)
  const [autoLaunch, setAutoLaunch] = useState(true)

  async function done() {
    if (pending || !state) return
    setPending(true)
    if (autoLaunch) {
      await setLaunchAtLogin(true)
      await updateSettings({ ...state.settings, launchAtLogin: true })
    }
    await markOnboardingDone()
    onDone()
  }

  return (
    <div className="h-screen w-screen bg-ink-950 b-grid-bg flex items-center justify-center p-12 select-none">
      <div
        data-tauri-drag-region
        className="b-card max-w-xl w-full p-10 animate-fade-up"
      >
        <div className="b-label mb-3">welcome</div>
        <h2 className="b-h1 mb-3">{COPY.appTitle}</h2>
        <p className="text-ink-300 mb-6">{COPY.tagline}</p>

        <h3 className="b-h3 mb-2">{COPY.limitationsTitle}</h3>
        <ul className="space-y-2 text-sm text-ink-400 mb-8">
          {HONEST_LIMITATIONS.map((line) => (
            <li key={line} className="flex gap-2">
              <span className="text-ink-600 select-none">—</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <label className="flex items-center gap-2 text-sm text-ink-300 mb-6 cursor-pointer">
          <input
            type="checkbox"
            checked={autoLaunch}
            onChange={(e) => setAutoLaunch(e.target.checked)}
            className="accent-ink-100"
          />
          Launch Bouncer at login (recommended)
        </label>

        <div className="flex justify-end">
          <button
            className="b-btn-primary"
            disabled={pending || !state}
            onClick={done}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
