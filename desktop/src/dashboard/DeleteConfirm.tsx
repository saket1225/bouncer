import { useState } from 'react'
import type { BlockedApp } from '@/shared/types'
import { COPY } from '@/shared/copy'
import { removeApp } from '@/shared/ipc'
import { Modal } from '@/components/Modal'

export function DeleteConfirm({
  app,
  onClose,
}: {
  app: BlockedApp
  onClose: () => void
}) {
  const [typed, setTyped] = useState('')
  const canRemove =
    typed.trim().toLowerCase() === app.name.toLowerCase()

  async function onRemove() {
    if (!canRemove) return
    await removeApp(app.bundleId)
    onClose()
  }

  return (
    <Modal onClose={onClose}>
      <h3 className="b-h2 mb-2">{COPY.deleteConfirmTitle}</h3>
      <p className="text-ink-400 text-sm mb-6">{COPY.deleteConfirmBody}</p>
      <input
        autoFocus
        className="b-input mb-4"
        placeholder={app.name}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onRemove()
        }}
      />
      <div className="flex justify-end gap-2">
        <button className="b-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          className="b-btn-danger"
          disabled={!canRemove}
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
    </Modal>
  )
}
