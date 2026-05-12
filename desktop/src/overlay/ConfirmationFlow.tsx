import { useState } from 'react'
import { buildSteps } from '@/shared/copy'
import { cancel, grant } from '@/shared/ipc'
import type { OverlayPayload } from '@/shared/types'

export function ConfirmationFlow({ payload }: { payload: OverlayPayload }) {
  const steps = buildSteps(payload.appName)
  const [idx, setIdx] = useState(0)
  const [typed, setTyped] = useState('')
  const [pending, setPending] = useState(false)
  const step = steps[idx]
  const isLast = idx === steps.length - 1
  const isType = step.kind === 'type'
  const canProceed =
    !isType ||
    typed.trim().toLowerCase() === (step.expected ?? '').trim().toLowerCase()

  async function onPrimary() {
    if (!canProceed || pending) return
    if (isLast) {
      setPending(true)
      await grant(payload.bundleId, payload.pid ?? null)
    } else {
      setIdx(idx + 1)
      setTyped('')
    }
  }

  async function onSecondary() {
    if (pending) return
    setPending(true)
    await cancel(payload.bundleId, payload.pid ?? null)
  }

  return (
    <div className="h-screen w-screen bg-ink-950 b-grid-bg flex items-center justify-center p-12">
      <div
        key={idx}
        className="b-card max-w-xl w-full p-10 text-center animate-fade-up"
      >
        <div className="b-label mb-3">
          Step {idx + 1} of {steps.length}
        </div>
        <h2 className="b-h1 mb-3">{step.title}</h2>
        <p className="text-ink-300 mb-8">{step.body}</p>
        {isType && (
          <input
            autoFocus
            className="b-input text-center mb-6"
            placeholder={step.placeholder}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canProceed) onPrimary()
            }}
          />
        )}
        <div className="flex justify-center gap-3">
          <button
            className="b-btn-ghost"
            onClick={onSecondary}
            disabled={pending}
          >
            {step.secondary}
          </button>
          <button
            className="b-btn-primary"
            disabled={!canProceed || pending}
            onClick={onPrimary}
          >
            {step.primary}
          </button>
        </div>
      </div>
    </div>
  )
}
