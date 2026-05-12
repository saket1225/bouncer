import { useEffect, useState } from 'react'
import type { BlockedApp } from '@/shared/types'
import { COPY } from '@/shared/copy'
import { DISABLE_COOLDOWN_SECONDS } from '@/shared/constants'
import { updateApp } from '@/shared/ipc'
import { Modal } from '@/components/Modal'

export function DisableConfirm({
  app,
  onClose,
}: {
  app: BlockedApp
  onClose: () => void
}) {
  const [t, setT] = useState(DISABLE_COOLDOWN_SECONDS)
  useEffect(() => {
    if (t <= 0) return
    const id = setTimeout(() => setT(t - 1), 1000)
    return () => clearTimeout(id)
  }, [t])

  async function onDisable() {
    await updateApp({ ...app, enabled: false })
    onClose()
  }

  return (
    <Modal onClose={onClose}>
      <h3 className="b-h2 mb-2">{COPY.disableConfirmTitle}</h3>
      <p className="text-ink-400 text-sm mb-6">{COPY.disableConfirmBody}</p>
      <div className="flex justify-end gap-2">
        <button className="b-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          className="b-btn-danger"
          disabled={t > 0}
          onClick={onDisable}
        >
          {t > 0 ? `Disable (${t}s)` : 'Disable'}
        </button>
      </div>
    </Modal>
  )
}
