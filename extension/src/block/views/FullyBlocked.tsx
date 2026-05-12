import { FULLY_BLOCKED_COPY } from '@/shared/copy'

export function FullyBlocked({ domain }: { domain: string }) {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <span className="b-label">{FULLY_BLOCKED_COPY.eyebrow}</span>
        <h1 className="b-h1">{domain}</h1>
        <p className="text-ink-100 text-base max-w-md">{FULLY_BLOCKED_COPY.body}</p>
      </div>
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
      <div className="flex items-center gap-2 pt-6 border-t border-ink-600">
        <span className="b-chip b-chip-blocked">{FULLY_BLOCKED_COPY.reasonChip}</span>
      </div>
    </div>
  )
}
