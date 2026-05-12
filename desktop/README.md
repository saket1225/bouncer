# Bouncer (desktop)

A friction-first macOS app blocker. The desktop sibling of the [Bouncer Chrome extension](../01-bouncer).

Block distracting apps fully, or give them a daily minute budget. When a blocked app comes to the front, Bouncer covers it with a fullscreen overlay. There is no casual bypass.

## How it works

- Bouncer polls `NSWorkspace.frontmostApplication` and decides allow / overlay.
- For limited apps, time accrues only while that app is frontmost and the user is not idle.
- A 7-step confirmation gate stands between you and a limited app, every new launch.
- When you spend your daily budget, Bouncer terminates the app and re-blocks it until the next reset.
- A native menu-bar item gives you one click to the dashboard.

## Install

You'll need Rust (≥ 1.77) and Node (≥ 20).

```bash
# 1. Install JS deps
npm install

# 2. Run in dev (compiles Rust + Vite, opens the app)
npm run tauri:dev
```

The first `tauri:dev` run compiles a lot of Rust — give it a few minutes.

To build a `.app` bundle:

```bash
npm run tauri:build
```

The bundle lands in `src-tauri/target/release/bundle/macos/`. Code signing / notarization are not configured — this is a dev build.

## First run

On first launch you see an onboarding screen with the honest limitations list. After that, the dashboard opens (and the menu-bar icon is there forever).

- Use **Add app** to pick an app from `/Applications` etc.
- Pick **Fully blocked** to ban it outright, or **Time limited** to set a daily minute budget (1–60 min).
- The toggle disables Bouncer's rule for that app — disabling has a 10-second cooldown.
- Removing an app from the list requires typing the app name.

## Honest limitations

- Bouncer can be quit from Activity Monitor or `killall` — only kernel extensions could prevent that, and Apple dropped them. Friction on the quit action is the best we get.
- When you launch a blocked app from Spotlight or Launchpad, it briefly flashes before the overlay covers it.
- Bouncer terminates blocked apps gracefully; if the app has unsaved work it may show its standard save prompt.
- Apps blocked here aren't blocked in the browser. Pair with the Chrome extension for web versions.
- Accessibility permission is requested for reliability, but Bouncer works without it.

## Folder structure

```
src/                       React UI (dashboard + overlay)
  shared/                  Types, copy, IPC wrappers, hooks
  dashboard/               Dashboard window components
  overlay/                 Overlay window components (the gate)
  components/              Shared UI primitives (Modal)
  styles/globals.css       Tailwind + b-* component classes

src-tauri/                 Rust core
  src/
    main.rs                Process entry
    lib.rs                 Tauri builder, plugin + command registration
    state.rs               In-memory + persisted state, change emit
    storage.rs             Atomic JSON file in ~/Library/Application Support/Bouncer
    engine.rs              Polls frontmost, decides allow/overlay, time tracking
    commands.rs            #[tauri::command] handlers + tray setup
    types.rs               serde structs (camelCase boundary)
    macos/
      workspace.rs         NSWorkspace.frontmostApplication
      apps.rs              Enumerate installed .app bundles + icons
      terminate.rs         NSRunningApplication.terminate
      idle.rs              CGEventSourceSecondsSinceLastEventType
      window.rs            NSWindow level + collectionBehavior FFI

scripts/generate-icons.mjs Dep-free PNG icon generator
```

## Acceptance checklist

- [ ] Onboarding shows on first launch
- [ ] Add app → pick a test app (e.g., Calculator) → set to limited 1 min
- [ ] Activate the test app → overlay covers it → 7-step gate works
- [ ] Type the app name correctly on step 6 → gate completes → overlay dismisses
- [ ] Re-activate → no re-gate (same PID is granted)
- [ ] Quit the app, relaunch → re-gate (new PID)
- [ ] Let the limit hit → overlay shows "out for today", app is terminated
- [ ] Disable → 10-second cooldown enforced
- [ ] Remove → must type the app name
