import { type ReactNode } from 'react'

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full flex flex-col">
      <header className="px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-paper" />
          <span className="text-sm tracking-tightish font-medium">Bouncer</span>
        </div>
        <span className="b-label">A friction-first guard</span>
      </header>
      <main className="flex-1 flex items-center justify-center px-6 pb-24">
        <div className="w-full max-w-xl animate-fade-up">{children}</div>
      </main>
      <footer className="px-8 py-6 b-label opacity-60">
        Bouncer can't stop you from disabling it in chrome://extensions. The friction is the point.
      </footer>
    </div>
  )
}
