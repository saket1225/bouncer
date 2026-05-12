import { useEffect, useState } from 'react'
import { MAX_LIMIT_MINUTES, MIN_LIMIT_MINUTES } from '@/shared/constants'
import { normalize } from '@/shared/domain'
import { getSites, setSites } from '@/shared/storage'
import type { Site, SiteMode } from '@/shared/types'

export interface SiteEditorProps {
  mode: 'create' | 'edit'
  initial?: Site
  onClose: () => void
}

export function SiteEditor({ mode, initial, onClose }: SiteEditorProps) {
  const [raw, setRaw] = useState(initial?.rawInput ?? '')
  const [normalized, setNormalized] = useState(initial?.normalizedDomain ?? '')
  const [m, setMode] = useState<SiteMode>(initial?.mode ?? 'limited')
  const [limit, setLimit] = useState(initial?.dailyLimitMinutes ?? 10)
  const [category, setCategory] = useState(initial?.category ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (mode === 'edit') return
    const n = normalize(raw)
    setNormalized(n ?? '')
  }, [raw, mode])

  const valid = !!normalized && limit >= MIN_LIMIT_MINUTES && limit <= MAX_LIMIT_MINUTES

  const onSave = async () => {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const sites = await getSites()
      if (mode === 'create' && sites[normalized]) {
        setError(`${normalized} is already in your list.`)
        setSaving(false)
        return
      }
      const now = Date.now()
      const next: Site = initial
        ? {
            ...initial,
            mode: m,
            dailyLimitMinutes: limit,
            category: category.trim() || undefined,
            updatedAt: now,
          }
        : {
            id: normalized,
            rawInput: raw.trim(),
            normalizedDomain: normalized,
            mode: m,
            dailyLimitMinutes: limit,
            enabled: true,
            category: category.trim() || undefined,
            createdAt: now,
            updatedAt: now,
          }
      sites[normalized] = next
      await setSites(sites)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-sm flex items-center justify-center px-4">
      <div className="w-full max-w-lg b-card p-8 animate-fade-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="b-h2">{mode === 'create' ? 'Add site' : 'Edit site'}</h2>
          <button className="b-label hover:text-paper transition-colors" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="b-label block">Domain</label>
            <input
              autoFocus={mode === 'create'}
              disabled={mode === 'edit'}
              className="b-input w-full disabled:opacity-50"
              placeholder="youtube.com or https://www.youtube.com/watch?v=…"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
            {raw && (
              <div className="text-xs text-ink-200">
                Normalized:{' '}
                <span className={normalized ? 'text-paper font-mono' : 'text-danger'}>
                  {normalized || 'unrecognized'}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="b-label block">Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <ModeOption
                active={m === 'blocked'}
                onClick={() => setMode('blocked')}
                title="Fully blocked"
                sub="No continue button. Ever."
              />
              <ModeOption
                active={m === 'limited'}
                onClick={() => setMode('limited')}
                title="Time limited"
                sub="Daily minutes with friction prompts."
              />
            </div>
          </div>

          {m === 'limited' && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <label className="b-label">Daily limit</label>
                <span className="text-paper num">{limit} min</span>
              </div>
              <input
                type="range"
                min={MIN_LIMIT_MINUTES}
                max={MAX_LIMIT_MINUTES}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full accent-paper"
              />
              <div className="flex justify-between text-[10px] text-ink-200 num">
                <span>{MIN_LIMIT_MINUTES}m</span>
                <span>{MAX_LIMIT_MINUTES}m</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="b-label block">Category (optional)</label>
            <input
              className="b-input w-full"
              placeholder="social, video, news…"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          {error && <div className="text-sm text-danger">{error}</div>}
        </div>

        <div className="flex items-center gap-3 mt-8">
          <button
            className="b-btn b-btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={!valid || saving}
            onClick={onSave}
          >
            {mode === 'create' ? 'Add site' : 'Save changes'}
          </button>
          <button className="b-btn b-btn-ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function ModeOption({
  active,
  onClick,
  title,
  sub,
}: {
  active: boolean
  onClick: () => void
  title: string
  sub: string
}) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-4 rounded-ctrl border transition-all ${
        active
          ? 'border-paper bg-ink-800'
          : 'border-ink-600 hover:border-ink-300 hover:bg-ink-800/50'
      }`}
    >
      <div className="text-sm font-medium text-paper">{title}</div>
      <div className="text-xs text-ink-200 mt-1">{sub}</div>
    </button>
  )
}
