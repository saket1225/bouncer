import { useEffect, useMemo, useState } from 'react'
import { addApp, listInstalledApps } from '@/shared/ipc'
import type { InstalledApp } from '@/shared/types'
import { COPY } from '@/shared/copy'
import { Modal } from '@/components/Modal'

export function AppPicker({
  existingBundles,
  onClose,
}: {
  existingBundles: Set<string>
  onClose: () => void
}) {
  const [installed, setInstalled] = useState<InstalledApp[] | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    listInstalledApps().then(setInstalled)
  }, [])

  const filtered = useMemo(() => {
    if (!installed) return []
    const q = query.trim().toLowerCase()
    return installed.filter(
      (a) =>
        !existingBundles.has(a.bundleId) &&
        (q === '' || a.name.toLowerCase().includes(q)),
    )
  }, [installed, query, existingBundles])

  async function pick(app: InstalledApp) {
    await addApp({
      bundleId: app.bundleId,
      name: app.name,
      iconDataUrl: app.iconDataUrl,
      mode: 'limited',
      dailyLimitMinutes: 20,
      enabled: true,
      createdAt: Date.now(),
    })
    onClose()
  }

  return (
    <Modal onClose={onClose}>
      <h3 className="b-h2 mb-1">{COPY.pickInstalledTitle}</h3>
      <p className="text-ink-400 text-sm mb-4">{COPY.pickInstalledBody}</p>
      <input
        autoFocus
        className="b-input mb-3"
        placeholder="Search…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="max-h-[420px] overflow-y-auto -mx-2 px-2 space-y-1">
        {installed === null ? (
          <div className="text-ink-500 text-sm p-3">
            Reading /Applications…
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-ink-500 text-sm p-3">No matches.</div>
        ) : (
          filtered.map((a) => (
            <button
              key={a.bundleId}
              onClick={() => pick(a)}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-ink-900 text-left transition-colors"
            >
              {a.iconDataUrl ? (
                <img
                  src={a.iconDataUrl}
                  alt=""
                  className="w-8 h-8 rounded-md"
                />
              ) : (
                <div className="w-8 h-8 rounded-md bg-ink-800" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-ink-100 text-sm truncate">{a.name}</div>
                <div className="text-[11px] text-ink-500 truncate">
                  {a.bundleId}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </Modal>
  )
}
