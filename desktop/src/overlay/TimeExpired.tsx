import { COPY } from '@/shared/copy'
import { cancel } from '@/shared/ipc'
import type { OverlayPayload } from '@/shared/types'

export function TimeExpired({ payload }: { payload: OverlayPayload }) {
  async function close() {
    await cancel(payload.bundleId, payload.pid ?? null)
  }
  return (
    <div className="h-screen w-screen bg-ink-950 b-grid-bg flex items-center justify-center p-12">
      <div className="b-card max-w-xl w-full p-10 text-center animate-fade-up">
        <div className="b-chip-blocked mx-auto mb-6 inline-flex">
          DAILY LIMIT REACHED
        </div>
        <h2 className="b-h1 mb-3">{COPY.expiredHeadline(payload.appName)}</h2>
        <p className="text-ink-300 mb-2">{COPY.expiredBody}</p>
        <p className="text-ink-500 text-sm mb-8">
          {COPY.expiredReset('at the next daily reset')}
        </p>
        <button className="b-btn-ghost" onClick={close}>
          {COPY.closeOverlay}
        </button>
      </div>
    </div>
  )
}
