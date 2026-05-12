import { useEffect, useMemo, useState } from 'react'
import { buildPrompts, type PromptStep } from '@/shared/copy'
import { getSettings, getSites, getUsage } from '@/shared/storage'
import { dateKey, formatRemaining, getRemainingSeconds, getUsedSeconds } from '@/shared/usage'

export function ConfirmationFlow({
  domain,
  target,
  tabId,
}: {
  domain: string
  target: string
  tabId: number
}) {
  const [prompts, setPrompts] = useState<PromptStep[]>([])
  const [step, setStep] = useState(0)
  const [typed, setTyped] = useState('')
  const [remainingLabel, setRemainingLabel] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const settings = await getSettings()
      const sites = await getSites()
      const usage = await getUsage()
      const site = sites[domain]
      const date = dateKey(new Date(), settings.resetTimeMinutes)
      const used = getUsedSeconds(usage, date, domain)
      const remaining = site ? getRemainingSeconds(site, used) : 0
      const label = formatRemaining(remaining)
      if (cancelled) return
      setRemainingLabel(label)
      setPrompts(buildPrompts({ domain, minutesLeft: label }))
    })()
    return () => {
      cancelled = true
    }
  }, [domain])

  const current = prompts[step]
  const total = prompts.length

  const onPrimary = async () => {
    if (current?.kind === 'type' && typed.trim().toLowerCase() !== current.expected.toLowerCase()) {
      return
    }
    if (step === total - 1) {
      await chrome.runtime.sendMessage({ type: 'grant', tabId, domain, target })
      return
    }
    setStep((s) => Math.min(total - 1, s + 1))
    setTyped('')
  }

  const onSecondary = async () => {
    await chrome.runtime.sendMessage({ type: 'cancel', tabId })
  }

  const progress = useMemo(() => Array.from({ length: total }), [total])

  if (!current) return null

  const primaryDisabled =
    current.kind === 'type' && typed.trim().toLowerCase() !== current.expected.toLowerCase()

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="b-label">Confirm to enter — {remainingLabel} left</span>
          <span className="b-label num">
            {String(step + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {progress.map((_, i) => (
            <div
              key={i}
              className={`h-px flex-1 transition-colors duration-300 ${
                i <= step ? 'bg-paper' : 'bg-ink-500'
              }`}
            />
          ))}
        </div>
      </div>

      <div key={step} className="space-y-4 animate-fade-up">
        <h1 className="b-h1">{current.title}</h1>
        {current.sub && <p className="text-ink-100 text-base max-w-md">{current.sub}</p>}
        {current.kind === 'type' && (
          <input
            autoFocus
            className="b-input w-full max-w-sm mt-3 font-mono"
            placeholder={current.expected}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !primaryDisabled) void onPrimary()
            }}
          />
        )}
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          className="b-btn b-btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
          onClick={onPrimary}
          disabled={primaryDisabled}
        >
          {current.primary}
        </button>
        <button className="b-btn b-btn-ghost" onClick={onSecondary}>
          {current.secondary}
        </button>
      </div>
    </div>
  )
}
