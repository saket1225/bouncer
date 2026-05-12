import { useEffect, useState } from 'react'
import { getAll, onChanged } from './storage'
import type { StorageShape } from './types'

export function useStorage(): StorageShape | null {
  const [state, setState] = useState<StorageShape | null>(null)
  useEffect(() => {
    let mounted = true
    void getAll().then((v) => {
      if (mounted) setState(v)
    })
    const unsub = onChanged(async () => {
      const next = await getAll()
      if (mounted) setState(next)
    })
    return () => {
      mounted = false
      unsub()
    }
  }, [])
  return state
}

export function useCurrentTab(): chrome.tabs.Tab | null {
  const [tab, setTab] = useState<chrome.tabs.Tab | null>(null)
  useEffect(() => {
    let mounted = true
    void chrome.tabs
      .query({ active: true, currentWindow: true })
      .then((tabs) => {
        if (mounted) setTab(tabs[0] ?? null)
      })
  }, [])
  return tab
}

export function useTick(ms = 1000): number {
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), ms)
    return () => clearInterval(id)
  }, [ms])
  return n
}
