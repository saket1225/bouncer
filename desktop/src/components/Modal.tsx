import type { ReactNode } from 'react'

export function Modal({
  children,
  onClose,
}: {
  children: ReactNode
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 bg-ink-950/80 backdrop-blur-sm grid place-items-center p-6 z-50 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="b-card p-6 max-w-md w-full animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
