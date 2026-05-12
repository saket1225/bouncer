import { useEffect, useState } from 'react'
import { useAppState } from '@/shared/hooks'
import { COPY } from '@/shared/copy'
import {
  getOverlayPayload,
  isOnboardingNeeded,
  subscribeOverlay,
} from '@/shared/ipc'
import type { AppState, OverlayPayload } from '@/shared/types'
import { AppsTab } from './AppsTab'
import { SettingsTab } from './SettingsTab'
import { Onboarding } from './Onboarding'
import { ConfirmationFlow } from '@/overlay/ConfirmationFlow'
import { FullyBlocked } from '@/overlay/FullyBlocked'
import { TimeExpired } from '@/overlay/TimeExpired'
import { WarningView } from '@/overlay/WarningView'

type TabId = 'apps' | 'settings'

export function DashboardApp() {
  const state = useAppState()
  const [tab, setTab] = useState<TabId>('apps')
  const [onboard, setOnboard] = useState<boolean | null>(null)
  const [payload, setPayload] = useState<OverlayPayload | null>(null)

  useEffect(() => {
    isOnboardingNeeded().then(setOnboard)
  }, [])

  useEffect(() => {
    let active = true
    let unlisten: (() => void) | null = null
    getOverlayPayload().then((p) => {
      if (active) setPayload(p)
    })
    subscribeOverlay((p) => {
      if (active) setPayload(p)
    }).then((un) => {
      if (!active) un()
      else unlisten = un
    })
    return () => {
      active = false
      if (unlisten) unlisten()
    }
  }, [])

  if (onboard === null || !state) {
    return (
      <div className="h-full grid place-items-center text-ink-500 text-sm">
        Loading…
      </div>
    )
  }

  // A pending block takes priority over normal dashboard usage.
  if (payload) {
    return <Gate payload={payload} />
  }

  if (onboard) {
    return <Onboarding onDone={() => setOnboard(false)} />
  }

  return <Tabs tab={tab} setTab={setTab} state={state} />
}

function Gate({ payload }: { payload: OverlayPayload }) {
  switch (payload.reason) {
    case 'blocked':
      return <FullyBlocked payload={payload} />
    case 'expired':
      return <TimeExpired payload={payload} />
    case 'limited':
      return <ConfirmationFlow payload={payload} />
    case 'warning':
    case 'warning_final':
      return <WarningView payload={payload} />
    default:
      return null
  }
}

function Tabs({
  tab,
  setTab,
  state,
}: {
  tab: TabId
  setTab: (t: TabId) => void
  state: AppState
}) {
  return (
    <div className="h-screen w-screen bg-ink-950 text-ink-100 flex flex-col">
      <header
        data-tauri-drag-region
        className="h-12 flex items-center justify-center border-b border-ink-900 select-none"
      >
        <div className="b-label tracking-[0.18em]">{COPY.appTitle}</div>
      </header>
      <nav className="flex justify-center gap-1 py-3 border-b border-ink-900">
        <TabBtn active={tab === 'apps'} onClick={() => setTab('apps')}>
          {COPY.tabApps}
        </TabBtn>
        <TabBtn active={tab === 'settings'} onClick={() => setTab('settings')}>
          {COPY.tabSettings}
        </TabBtn>
      </nav>
      <main className="flex-1 overflow-auto">
        {tab === 'apps' ? (
          <AppsTab state={state} />
        ) : (
          <SettingsTab state={state} />
        )}
      </main>
    </div>
  )
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 text-sm rounded-full transition-colors ${
        active
          ? 'bg-ink-100 text-ink-950'
          : 'text-ink-400 hover:text-ink-100 hover:bg-ink-900'
      }`}
    >
      {children}
    </button>
  )
}
