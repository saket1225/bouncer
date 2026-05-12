import { COPY } from '@/shared/copy'
import { cancel, continueWarning } from '@/shared/ipc'
import type { OverlayPayload } from '@/shared/types'

export function WarningView({ payload }: { payload: OverlayPayload }) {
  const isFinal = payload.reason === 'warning_final'
  const headline = isFinal
    ? COPY.warningFinal(payload.appName)
    : COPY.warning(payload.warningPercent ?? 0, payload.appName)

  async function stay() {
    await continueWarning()
  }
  async function leave() {
    await cancel(payload.bundleId, payload.pid ?? null)
  }

  return (
    <div className="h-screen w-screen bg-ink-950 b-grid-bg flex items-center justify-center p-12">
      <div className="b-card max-w-xl w-full p-10 text-center animate-fade-up">
        <div
          className={`mx-auto mb-6 inline-flex ${
            isFinal ? 'b-chip-blocked' : 'b-chip-muted'
          }`}
        >
          {isFinal ? 'LAST CALL' : 'CHECK-IN'}
        </div>
        <h2 className="b-h1 mb-8">{headline}</h2>
        <div className="flex justify-center gap-3">
          <button className="b-btn-ghost" onClick={leave}>
            {COPY.warningOut}
          </button>
          <button className="b-btn-primary" onClick={stay}>
            {COPY.warningContinue}
          </button>
        </div>
      </div>
    </div>
  )
}
