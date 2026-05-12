import { useState } from 'react'
import type { AppState } from '@/shared/types'
import { COPY } from '@/shared/copy'
import { AppPicker } from './AppPicker'
import { AppRow } from './AppRow'

export function AppsTab({ state }: { state: AppState }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const apps = Object.values(state.apps).sort((a, b) =>
    a.name.localeCompare(b.name),
  )

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="b-h2">{COPY.tabApps}</h2>
        <button
          className="b-btn-primary"
          onClick={() => setPickerOpen(true)}
        >
          {COPY.addAppBtn}
        </button>
      </div>

      {apps.length === 0 ? (
        <div className="b-card p-10 text-center">
          <h3 className="b-h3 mb-2">{COPY.emptyAppsTitle}</h3>
          <p className="text-ink-400 text-sm mb-6">{COPY.emptyAppsBody}</p>
          <button
            className="b-btn-primary"
            onClick={() => setPickerOpen(true)}
          >
            {COPY.addAppBtn}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <AppRow key={app.bundleId} app={app} state={state} />
          ))}
        </div>
      )}

      {pickerOpen && (
        <AppPicker
          existingBundles={new Set(Object.keys(state.apps))}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}
