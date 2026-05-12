# Bouncer

A strict, friction-first website blocker for Chrome. Block sites fully, or give them a daily minute budget — no easy backdoor.

Bouncer's whole personality is friction. It doesn't pretend to be impossible to bypass. It just refuses to let you slip into a site you don't trust yourself around by accident, on autopilot, with no thought.

---

## What it does

- **Fully blocked** sites simply will not open. There is no "continue anyway" button.
- **Time limited** sites get a daily minute budget (1–60 min). Every entry runs through a 7-step confirmation flow. The timer only starts after you finish the flow.
- **Active-time tracking** counts only the focused tab. Switch away, the timer pauses. Come back, it resumes. Multiple tabs of the same site don't double-count.
- **Interval warnings** pop a small modal every time you cross another 10% of a daily limit (5–50%, configurable). At 90% you get a final warning.
- **Time expired** kicks you out for the rest of the day. Refreshing doesn't help. Daily reset clears it.
- **Bypass coverage**: `www.`, `m.`, subdomains, http/https, paths, query strings, refreshes, new tabs.

---

## Install locally (load unpacked)

You'll need Node 18+ and npm.

```bash
git clone <this repo>
cd 01-bouncer
npm install
npm run build
```

Then in Chrome:

1. Open `chrome://extensions`
2. Toggle **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `dist/` folder this repo just produced

That's it. The Bouncer icon should appear in your toolbar.

### Dev mode (hot reload)

```bash
npm run dev
```

Then in `chrome://extensions`, **Load unpacked** the `dist/` folder. Vite + CRXJS will rebuild on save; reload the extension from `chrome://extensions` to pick up service-worker changes.

---

## How blocking works

When you navigate to a URL, Bouncer's background service worker intercepts in `webNavigation.onBeforeNavigate`:

1. The URL is normalized to its registrable domain (`m.youtube.com/watch?v=x` → `youtube.com`) via the public suffix list.
2. If no enabled rule matches → traffic flows through unchanged.
3. If the matched rule is **Fully blocked** → tab is redirected to the Bouncer block page.
4. If **Time limited** and today's allowance is exhausted → tab is redirected to the Time Expired page.
5. If **Time limited** with time remaining and the tab does not have an active grant → tab is redirected to the 7-step confirmation flow.
6. After you finish the confirmation flow, the service worker writes a grant `{ tabId → domain }` and re-navigates the tab to the original URL. The grant is per-tab, so a new tab triggers a fresh flow.

A grant is invalidated when:

- the tab navigates to a different domain
- the tab is closed
- the daily reset fires
- the daily allowance runs out (Bouncer force-redirects every tab on that domain to the expired page)

---

## How time tracking works

A single "active context" `(tabId, domain, startedAt)` is kept in `chrome.storage.local`. It changes when:

- the active tab changes (`tabs.onActivated`)
- the active tab navigates to a new URL (`tabs.onUpdated`, `webNavigation.onCommitted`)
- the focused window changes (`windows.onFocusChanged`, including `WINDOW_ID_NONE`)
- the OS reports idle/locked (`idle.onStateChanged`)
- the active tab's content script reports visibility change

On every context change and every 15-second alarm tick, Bouncer flushes the elapsed time into today's `usage[date][domain]`, capped against suspiciously long gaps (>2 min — usually the SW was asleep, not you scrolling).

When usage crosses the next 10% threshold (configurable in Settings), the SW pushes a `warning:show` message to the active tab's content script, which renders a shadow-DOM overlay. While the overlay is up, the active context is cleared, which pauses accumulation. Dismissing the overlay either resumes ("Yes, continue") or revokes the grant and force-redirects to the expired page ("No, get me out").

---

## Known limitations

These are deliberate, not bugs:

- Anyone with access to `chrome://extensions` can disable Bouncer in two clicks. Bouncer can't prevent that, and pretending otherwise would be dishonest.
- Incognito works only if you manually enable Bouncer for incognito in `chrome://extensions`.
- Other browsers, other devices, DNS-level filtering, and VPN-routed lookups are out of scope.
- Service workers in MV3 are killed aggressively. Bouncer persists every piece of state to `chrome.storage.local` so it survives restarts; the tradeoff is that pauses near SW death may lose a few seconds either way.
- Single-page apps that swap domain in-place via `history.pushState` to a different registrable domain are rare but unsupported.

The goal is to remove casual, low-effort bypasses — autopilot habits — not to be prison-grade.

---

## Folder structure

```
src/
  background/
    service-worker.ts     # entry point; wires all chrome.* listeners
    blocker.ts            # decide(url, tabId) → allow | redirect
    timer.ts              # active context, flush, warning + expire checks
    grants.ts             # per-tab grant CRUD against chrome.storage.local
    alarms.ts             # tick + daily-reset alarm scheduling
  content/
    activity.ts           # visibility + heartbeat reporter, warning overlay
  popup/
    popup.html, main.tsx, Popup.tsx
  options/
    options.html, main.tsx, OptionsApp.tsx
    components/
      SiteEditor.tsx, SiteRow.tsx, SiteDetail.tsx
      DeleteConfirm.tsx, DisableConfirm.tsx, SettingsPanel.tsx
  block/
    block.html, main.tsx, BlockPage.tsx
    ConfirmationFlow.tsx
    Shell.tsx
    views/
      FullyBlocked.tsx
      TimeExpired.tsx
  shared/
    types.ts, storage.ts, domain.ts, usage.ts
    constants.ts, copy.ts, hooks.ts
  styles/globals.css
  manifest.ts             # CRXJS-generated MV3 manifest
```

---

## Acceptance checklist

- Load unpacked in Chrome (no manifest or build errors)
- Add `youtube.com` as Fully blocked → `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtube.com/watch?v=x` all redirect to the block page
- Add `reddit.com` with 10 min/day → first visit shows 7-step confirmation
- After confirming, reddit loads; timer starts
- Switch away → counter pauses; return → resumes
- Two reddit tabs → only one counts
- Cross 10%, 20%, …, 90% thresholds → overlay appears each time, timer pauses while overlay is up
- At 100% → kicked to expired page; refresh stays expired
- Browser restart → settings, usage, and pending state persist
- Local midnight → counters reset, grants clear, warnings reset
- Delete site requires typing the domain
- Disable site has a 10s cooldown before it actually toggles off
- Popup mirrors current tab state live
