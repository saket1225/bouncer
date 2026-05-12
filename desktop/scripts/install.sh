#!/usr/bin/env bash
# Installs the freshly-built Bouncer.app into /Applications, removes the
# quarantine attribute (locally-built apps don't have one normally, but this
# is harmless), and opens it for first run.
#
# Order matters: install to /Applications BEFORE enabling launch-at-login
# from inside Bouncer, so the LaunchAgent points at a stable path.

set -euo pipefail

SCRIPT_DIR="$( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
ROOT="$( cd -- "$SCRIPT_DIR/.." &> /dev/null && pwd )"
APP_SRC="$ROOT/src-tauri/target/release/bundle/macos/Bouncer.app"
APP_DST="/Applications/Bouncer.app"

if [[ ! -d "$APP_SRC" ]]; then
  echo "error: build artifact not found at $APP_SRC"
  echo "run \`npm run tauri:build\` first."
  exit 1
fi

if [[ -d "$APP_DST" ]]; then
  echo "→ removing existing $APP_DST"
  # If Bouncer is running from there, quit it first.
  osascript -e 'tell application "Bouncer" to quit' 2>/dev/null || true
  sleep 1
  rm -rf "$APP_DST"
fi

echo "→ copying Bouncer.app to /Applications"
cp -R "$APP_SRC" "$APP_DST"

echo "→ clearing quarantine attribute (if any)"
xattr -dr com.apple.quarantine "$APP_DST" 2>/dev/null || true

echo "→ opening Bouncer"
open "$APP_DST"

echo
echo "Done."
echo "  - First launch shows onboarding; check 'Launch at login' to start with your laptop."
echo "  - From then on, Bouncer lives in the menu bar."
echo "  - Closing the dashboard window doesn't quit it — that's intentional."
