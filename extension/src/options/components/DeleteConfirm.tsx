import { useState } from 'react'
import { DELETE_FRICTION_COPY } from '@/shared/copy'

export function DeleteConfirm({
  domain,
  onCancel,
  onConfirm,
}: {
  domain: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const [typed, setTyped] = useState('')
  const copy = DELETE_FRICTION_COPY(domain)
  const matches = typed.trim().toLowerCase() === copy.expected.toLowerCase()

  return (
    <div className="fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-sm flex items-center justify-center px-4">
      <div className="w-full max-w-md b-card p-8 animate-fade-up">
        <h2 className="b-h2 mb-2">{copy.title}</h2>
        <p className="text-ink-100 text-sm mb-6">{copy.sub}</p>
        <input
          autoFocus
          className="b-input w-full font-mono mb-6"
          placeholder={copy.expected}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches) onConfirm()
          }}
        />
        <div className="flex items-center gap-3">
          <button
            className="b-btn b-btn-danger disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={!matches}
            onClick={onConfirm}
          >
            Remove site
          </button>
          <button className="b-btn b-btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
