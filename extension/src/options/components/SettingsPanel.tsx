import { useState } from 'react'
import { HONEST_LIMITATIONS } from '@/shared/copy'
import { setSettings } from '@/shared/storage'
import type { Settings } from '@/shared/types'

export function SettingsPanel({ settings }: { settings: Settings }) {
  const [warningInterval, setWarningInterval] = useState(settings.warningIntervalPercent)
  const [resetMinutes, setResetMinutes] = useState(settings.resetTimeMinutes)
  const [promptCount] = useState(settings.promptCount)
  const [saving, setSaving] = useState(false)

  const onSave = async () => {
    setSaving(true)
    try {
      await setSettings({
        ...settings,
        warningIntervalPercent: warningInterval,
        resetTimeMinutes: resetMinutes,
        promptCount,
      })
    } finally {
      setSaving(false)
    }
  }

  const resetHours = Math.floor(resetMinutes / 60)
  const resetMins = resetMinutes % 60

  return (
    <div className="space-y-10">
      <div>
        <h2 className="b-h2 mb-1">Settings</h2>
        <p className="text-sm text-ink-200">Tune Bouncer to your taste.</p>
      </div>

      <section className="b-card p-6 space-y-6">
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <label className="b-label">Warning interval</label>
            <span className="text-paper num">{warningInterval}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={50}
            step={5}
            value={warningInterval}
            onChange={(e) => setWarningInterval(Number(e.target.value))}
            className="w-full accent-paper"
          />
          <p className="text-xs text-ink-200">
            Bouncer nags you each time you cross another {warningInterval}% of a site's daily limit.
          </p>
        </div>

        <div className="b-divider" />

        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <label className="b-label">Daily reset</label>
            <span className="text-paper num">
              {String(resetHours).padStart(2, '0')}:{String(resetMins).padStart(2, '0')}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={23 * 60 + 59}
            step={30}
            value={resetMinutes}
            onChange={(e) => setResetMinutes(Number(e.target.value))}
            className="w-full accent-paper"
          />
          <p className="text-xs text-ink-200">
            Default is midnight local time. Counters reset, grants clear, warnings reset.
          </p>
        </div>

        <div className="b-divider" />

        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label className="b-label">Confirmation prompts</label>
            <span className="text-paper num">{promptCount}</span>
          </div>
          <p className="text-xs text-ink-200">
            The seven-step flow that gates every entry into a time-limited site. Locked at 7 for now.
          </p>
        </div>
      </section>

      <button
        className="b-btn b-btn-primary disabled:opacity-40"
        disabled={saving}
        onClick={onSave}
      >
        {saving ? 'Saving…' : 'Save settings'}
      </button>

      <section>
        <h3 className="b-h3 mb-3">Honest limitations</h3>
        <ul className="space-y-2">
          {HONEST_LIMITATIONS.map((line, i) => (
            <li key={i} className="text-sm text-ink-100 flex gap-3">
              <span className="text-ink-300 num">0{i + 1}</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
