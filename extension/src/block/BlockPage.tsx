import { useMemo } from 'react'
import { ConfirmationFlow } from './ConfirmationFlow'
import { Shell } from './Shell'
import { FullyBlocked } from './views/FullyBlocked'
import { TimeExpired } from './views/TimeExpired'

export function BlockPage() {
  const params = useMemo(() => new URLSearchParams(window.location.search), [])
  const type = (params.get('type') ?? 'blocked') as 'blocked' | 'expired' | 'confirm'
  const domain = params.get('domain') ?? ''
  const target = params.get('target') ?? ''
  const tabId = Number(params.get('tabId') ?? '-1')

  return (
    <Shell>
      {type === 'blocked' && <FullyBlocked domain={domain} />}
      {type === 'expired' && <TimeExpired domain={domain} />}
      {type === 'confirm' && tabId >= 0 && target && (
        <ConfirmationFlow domain={domain} target={target} tabId={tabId} />
      )}
    </Shell>
  )
}
