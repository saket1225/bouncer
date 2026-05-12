// Content script: reports visibility/heartbeat and renders warning overlays.

const HEARTBEAT_MS = 10_000

let lastVisible = !document.hidden
let heartbeatTimer: number | null = null

function postVisibility(visible: boolean) {
  try {
    chrome.runtime.sendMessage({ type: 'visibility', visible })
  } catch {
    // SW asleep / context invalidated
  }
}

function reportVisible() {
  const v = document.visibilityState === 'visible' && document.hasFocus()
  if (v !== lastVisible) {
    lastVisible = v
    postVisibility(v)
  }
}

function heartbeat() {
  if (document.visibilityState !== 'visible') return
  try {
    chrome.runtime.sendMessage({ type: 'heartbeat' })
  } catch {
    // ignore
  }
}

document.addEventListener('visibilitychange', reportVisible)
window.addEventListener('focus', reportVisible)
window.addEventListener('blur', reportVisible)
window.addEventListener('pagehide', () => postVisibility(false))
window.addEventListener('beforeunload', () => postVisibility(false))

reportVisible()
heartbeatTimer = window.setInterval(heartbeat, HEARTBEAT_MS)

window.addEventListener('unload', () => {
  if (heartbeatTimer) clearInterval(heartbeatTimer)
})

// ----- Warning overlay -----

interface OverlayPayload {
  title: string
  sub: string
  primary: string
  secondary: string
  tier: 'interval' | 'final'
  domain: string
  tabId: number
}

let overlayHost: HTMLDivElement | null = null
let overlayShadow: ShadowRoot | null = null

function ensureOverlayHost(): { host: HTMLDivElement; shadow: ShadowRoot } {
  if (overlayHost && overlayShadow && document.body.contains(overlayHost)) {
    return { host: overlayHost, shadow: overlayShadow }
  }
  const host = document.createElement('div')
  host.id = 'bouncer-overlay-host'
  host.style.all = 'initial'
  host.style.position = 'fixed'
  host.style.inset = '0'
  host.style.zIndex = '2147483647'
  host.style.pointerEvents = 'none'
  const shadow = host.attachShadow({ mode: 'open' })
  document.documentElement.appendChild(host)
  overlayHost = host
  overlayShadow = shadow
  return { host, shadow }
}

function removeOverlay() {
  if (overlayHost && overlayHost.parentNode) {
    overlayHost.parentNode.removeChild(overlayHost)
  }
  overlayHost = null
  overlayShadow = null
}

function renderOverlay(payload: OverlayPayload, onPrimary: () => void, onSecondary: () => void) {
  const { shadow } = ensureOverlayHost()
  shadow.innerHTML = `
    <style>
      @import url('https://rsms.me/inter/inter.css');
      :host, * { box-sizing: border-box; }
      .scrim {
        position: fixed; inset: 0;
        background: rgba(10,10,10,0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
        color: #FAFAFA;
        pointer-events: auto;
        animation: fadeIn 220ms ease-out both;
      }
      .card {
        width: min(520px, calc(100vw - 32px));
        background: #111111;
        border: 1px solid #232323;
        border-radius: 12px;
        padding: 32px;
        box-shadow: 0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 28px rgba(0,0,0,0.45);
        animation: fadeUp 260ms cubic-bezier(0.2,0.7,0.2,1) both;
      }
      .eyebrow {
        font-size: 11px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #8A8A8A;
        margin-bottom: 12px;
      }
      .eyebrow.final { color: #FF5C5C; }
      h1 {
        font-size: 28px;
        letter-spacing: -0.024em;
        line-height: 1.1;
        margin: 0 0 10px;
        font-weight: 600;
      }
      p {
        font-size: 14px;
        color: #B5B5B5;
        margin: 0 0 24px;
        line-height: 1.5;
      }
      .row { display: flex; gap: 10px; }
      button {
        appearance: none;
        border: none;
        font: inherit;
        cursor: pointer;
        padding: 0 16px;
        height: 40px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        letter-spacing: -0.012em;
        transition: background 150ms, color 150ms, border-color 150ms;
      }
      button.primary {
        background: #FAFAFA;
        color: #0A0A0A;
      }
      button.primary:hover { background: rgba(250,250,250,0.92); }
      button.secondary {
        background: transparent;
        color: #FAFAFA;
        border: 1px solid #232323;
      }
      button.secondary:hover { background: #161616; }
      @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
      @keyframes fadeUp {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
    </style>
    <div class="scrim" role="dialog" aria-modal="true">
      <div class="card">
        <div class="eyebrow ${payload.tier === 'final' ? 'final' : ''}">${
    payload.tier === 'final' ? 'Final warning' : 'Heads up'
  }</div>
        <h1></h1>
        <p></p>
        <div class="row">
          <button class="primary"></button>
          <button class="secondary"></button>
        </div>
      </div>
    </div>
  `
  const h1 = shadow.querySelector('h1')!
  const p = shadow.querySelector('p')!
  const primary = shadow.querySelector('button.primary')! as HTMLButtonElement
  const secondary = shadow.querySelector('button.secondary')! as HTMLButtonElement
  h1.textContent = payload.title
  p.textContent = payload.sub
  primary.textContent = payload.primary
  secondary.textContent = payload.secondary
  primary.addEventListener('click', () => {
    removeOverlay()
    onPrimary()
  })
  secondary.addEventListener('click', () => {
    removeOverlay()
    onSecondary()
  })
}

function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.ceil(seconds))}s`
  return `${Math.floor(seconds / 60)}m`
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'warning:show') {
    return false
  }
  const {
    tier,
    percent,
    usedSeconds,
    remainingSeconds,
    domain,
  }: {
    tier: 'interval' | 'final'
    percent: number
    usedSeconds: number
    remainingSeconds: number
    limitSeconds: number
    domain: string
  } = message

  const usedMin = Math.max(1, Math.floor(usedSeconds / 60))
  const remainingLabel = formatMinutes(remainingSeconds)

  const payload: OverlayPayload =
    tier === 'final'
      ? {
          tier: 'final',
          title: 'Final warning.',
          sub: `You've burned 90% of ${domain} today. Only ${remainingLabel} left.`,
          primary: 'Use the last bit',
          secondary: 'Get me out now',
          domain,
          tabId: -1,
        }
      : {
          tier: 'interval',
          title: `${usedMin}m on ${domain} today.`,
          sub: `That's ${percent}% of your daily limit. ${remainingLabel} left.`,
          primary: 'Yes, continue',
          secondary: 'No, get me out',
          domain,
          tabId: -1,
        }

  renderOverlay(
    payload,
    () => {
      try {
        chrome.runtime.sendMessage({
          type: 'warning:dismiss',
          continue: true,
          domain,
          tabId: -1,
        })
      } catch {
        // ignore
      }
    },
    () => {
      try {
        chrome.runtime.sendMessage({
          type: 'warning:dismiss',
          continue: false,
          domain,
          tabId: -1,
        })
      } catch {
        // ignore
      }
    },
  )
  sendResponse({ ok: true })
  return true
})
