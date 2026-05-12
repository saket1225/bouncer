import { useMemo, useState } from 'react'
import { useStorage } from '@/shared/hooks'
import { getSites, setSites } from '@/shared/storage'
import { dateKey, getUsedSeconds } from '@/shared/usage'
import type { Site } from '@/shared/types'
import { DeleteConfirm } from './components/DeleteConfirm'
import { DisableConfirm } from './components/DisableConfirm'
import { SettingsPanel } from './components/SettingsPanel'
import { SiteDetail } from './components/SiteDetail'
import { SiteEditor } from './components/SiteEditor'
import { SiteRow } from './components/SiteRow'

type Tab = 'sites' | 'settings'

export function OptionsApp() {
  const state = useStorage()
  const [tab, setTab] = useState<Tab>('sites')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState<{ mode: 'create' | 'edit'; site?: Site } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Site | null>(null)
  const [pendingDisable, setPendingDisable] = useState<Site | null>(null)

  const sites = useMemo(() => Object.values(state?.sites ?? {}), [state?.sites])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return sites
    return sites.filter(
      (s) => s.normalizedDomain.includes(q) || s.category?.toLowerCase().includes(q),
    )
  }, [sites, search])

  const today = useMemo(() => dateKey(new Date(), state?.settings.resetTimeMinutes ?? 0), [state?.settings.resetTimeMinutes])
  const selected = selectedId ? state?.sites[selectedId] : null

  const onToggleSite = async (site: Site) => {
    if (site.enabled) {
      setPendingDisable(site)
      return
    }
    const sitesMap = await getSites()
    sitesMap[site.normalizedDomain] = { ...site, enabled: true, updatedAt: Date.now() }
    await setSites(sitesMap)
  }

  const onConfirmDisable = async () => {
    if (!pendingDisable) return
    const sitesMap = await getSites()
    sitesMap[pendingDisable.normalizedDomain] = {
      ...pendingDisable,
      enabled: false,
      updatedAt: Date.now(),
    }
    await setSites(sitesMap)
    setPendingDisable(null)
  }

  const onConfirmDelete = async () => {
    if (!pendingDelete) return
    const sitesMap = await getSites()
    delete sitesMap[pendingDelete.normalizedDomain]
    await setSites(sitesMap)
    if (selectedId === pendingDelete.normalizedDomain) setSelectedId(null)
    setPendingDelete(null)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-8 py-6 border-b border-ink-600 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-paper" />
          <span className="text-base font-medium tracking-tightish">Bouncer</span>
          <span className="b-label opacity-50">v0.1</span>
        </div>
        <nav className="flex items-center gap-1">
          <TabButton active={tab === 'sites'} onClick={() => setTab('sites')}>
            Sites
          </TabButton>
          <TabButton active={tab === 'settings'} onClick={() => setTab('settings')}>
            Settings
          </TabButton>
        </nav>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_440px]">
        <div className="border-r border-ink-600 min-h-0">
          {tab === 'sites' ? (
            <div className="p-8 space-y-6 max-w-3xl">
              <div className="flex items-end justify-between gap-6 flex-wrap">
                <div>
                  <span className="b-label">Your list</span>
                  <h1 className="b-h1 mt-1">Bouncer keeps the door.</h1>
                </div>
                <button className="b-btn b-btn-primary" onClick={() => setEditorOpen({ mode: 'create' })}>
                  Add site
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  className="b-input flex-1"
                  placeholder="Search domains or categories…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <span className="b-label num">
                  {filtered.length} / {sites.length}
                </span>
              </div>

              <div className="b-card overflow-hidden">
                {filtered.length === 0 ? (
                  <div className="p-16 text-center">
                    <div className="b-label mb-3">No sites yet</div>
                    <p className="text-ink-100 text-sm max-w-sm mx-auto">
                      Add the first website you don't trust yourself around. Bouncer takes it from there.
                    </p>
                  </div>
                ) : (
                  filtered.map((site) => (
                    <SiteRow
                      key={site.normalizedDomain}
                      site={site}
                      usedSeconds={getUsedSeconds(state?.usage ?? {}, today, site.normalizedDomain)}
                      selected={selectedId === site.normalizedDomain}
                      onSelect={() => setSelectedId(site.normalizedDomain)}
                      onToggle={() => void onToggleSite(site)}
                      onDelete={() => setPendingDelete(site)}
                    />
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 max-w-2xl">{state && <SettingsPanel settings={state.settings} />}</div>
          )}
        </div>

        <aside className="p-8 bg-ink-900/40">
          {tab === 'sites' && selected ? (
            <SiteDetail site={selected} onEdit={() => setEditorOpen({ mode: 'edit', site: selected })} />
          ) : tab === 'sites' ? (
            <EmptyDetail />
          ) : (
            <SettingsAside />
          )}
        </aside>
      </div>

      {editorOpen && (
        <SiteEditor
          mode={editorOpen.mode}
          initial={editorOpen.site}
          onClose={() => setEditorOpen(null)}
        />
      )}
      {pendingDelete && (
        <DeleteConfirm
          domain={pendingDelete.normalizedDomain}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void onConfirmDelete()}
        />
      )}
      {pendingDisable && (
        <DisableConfirm
          domain={pendingDisable.normalizedDomain}
          onCancel={() => setPendingDisable(null)}
          onConfirm={() => void onConfirmDisable()}
        />
      )}
    </div>
  )
}

function TabButton({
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
      className={`px-3 h-9 rounded-ctrl text-sm transition-colors ${
        active ? 'bg-ink-800 text-paper' : 'text-ink-100 hover:text-paper hover:bg-ink-800/60'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyDetail() {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="max-w-xs text-center">
        <div className="b-label mb-3">Select a site</div>
        <p className="text-ink-100 text-sm">
          Pick a row to see today's usage, history, and edit options.
        </p>
      </div>
    </div>
  )
}

function SettingsAside() {
  return (
    <div className="h-full flex items-start">
      <div className="max-w-xs">
        <div className="b-label mb-3">Heads up</div>
        <p className="text-ink-100 text-sm leading-relaxed">
          Bouncer is built around friction, not impossibility. The point isn't to make a website
          impossible — it's to make showing up there a deliberate, slightly annoying choice.
        </p>
      </div>
    </div>
  )
}
