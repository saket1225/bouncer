import { useEffect, useState } from 'react'
import { getState, subscribeState } from './ipc'
import type { AppState } from './types'

export function useAppState() {
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => {
    let active = true
    let unlisten: (() => void) | null = null
    getState().then((s) => {
      if (active) setState(s)
    })
    subscribeState((s) => {
      if (active) setState(s)
    }).then((un) => {
      if (!active) un()
      else unlisten = un
    })
    return () => {
      active = false
      if (unlisten) unlisten()
    }
  }, [])
  return state
}
