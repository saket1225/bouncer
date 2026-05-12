# Bouncer

A friction-first blocker for the websites and apps you keep losing time to.

This repo contains:

- **`extension/`** — a Chrome (Manifest V3) extension that blocks websites.
- **`desktop/`** — a macOS app (Tauri + React + Rust) that blocks native apps.
- **`site/`** — the [landing page](https://saket1225.github.io/bouncer/) (GitHub Pages).

Bouncer doesn't do anything cute. Two modes per site/app: **fully blocked** (no continue button, walk away) or **time limited** (a daily minute budget). A 7-step confirmation gate stands between you and a limited target — every new launch, every new tab. There is no shared cloud and no telemetry; everything runs locally on your machine.

## Install

The friendly way: **[grab the latest release](https://github.com/saket1225/bouncer/releases/latest)**.

- **Chrome extension** — download `bouncer-extension.zip`, unzip somewhere stable, open `chrome://extensions`, turn on Developer mode, hit "Load unpacked", pick the folder.
- **macOS app** — download `Bouncer.dmg`, open it, drag `Bouncer.app` to `/Applications`. First launch: right-click → Open → confirm (the build isn't signed). After that it lives in your menu bar.

The dev way: clone and build yourself. See each subfolder's README.

## Honest limitations

- This is not malware-grade blocking. Bouncer can be quit from Activity Monitor or disabled from `chrome://extensions`. The whole pitch is *friction*, not lockdown.
- The desktop app blocks apps. The extension blocks websites. Use them together for full coverage.
- macOS app currently supports Apple Silicon (arm64). x86_64 build isn't shipped, but `cargo tauri build --target x86_64-apple-darwin` will produce one.

## Layout

```
bouncer/
├── extension/   Chrome MV3 extension (TypeScript + React + Vite)
├── desktop/     macOS app (Tauri 2 + React + Rust)
├── site/        Static landing page served via GitHub Pages
├── README.md
└── LICENSE      MIT
```

## License

MIT — see [LICENSE](./LICENSE).
