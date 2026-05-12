import { invoke } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import type {
  AppState,
  BlockedApp,
  InstalledApp,
  OverlayPayload,
  Settings,
} from './types'

export async function getState(): Promise<AppState> {
  return invoke<AppState>('get_state')
}

export async function listInstalledApps(): Promise<InstalledApp[]> {
  return invoke<InstalledApp[]>('list_installed_apps')
}

export async function addApp(app: BlockedApp): Promise<void> {
  await invoke('add_app', { app })
}

export async function updateApp(app: BlockedApp): Promise<void> {
  await invoke('update_app', { app })
}

export async function removeApp(bundleId: string): Promise<void> {
  await invoke('remove_app', { bundleId })
}

export async function updateSettings(settings: Settings): Promise<void> {
  await invoke('update_settings', { settings })
}

export async function grant(bundleId: string, pid: number | null): Promise<void> {
  await invoke('grant', { bundleId, pid })
}

export async function cancel(bundleId: string, pid: number | null): Promise<void> {
  await invoke('cancel', { bundleId, pid })
}

export async function dismissOverlay(): Promise<void> {
  await invoke('dismiss_overlay')
}

export async function continueWarning(): Promise<void> {
  await invoke('continue_warning')
}

export async function quitApp(): Promise<void> {
  await invoke('quit_app')
}

export async function getOverlayPayload(): Promise<OverlayPayload | null> {
  return invoke<OverlayPayload | null>('get_overlay_payload')
}

export async function setLaunchAtLogin(enabled: boolean): Promise<void> {
  await invoke('set_launch_at_login', { enabled })
}

export async function isOnboardingNeeded(): Promise<boolean> {
  return invoke<boolean>('is_onboarding_needed')
}

export async function markOnboardingDone(): Promise<void> {
  await invoke('mark_onboarding_done')
}

export async function subscribeState(
  cb: (s: AppState) => void,
): Promise<UnlistenFn> {
  return listen<AppState>('bouncer://state', (e) => cb(e.payload))
}

export async function subscribeOverlay(
  cb: (p: OverlayPayload) => void,
): Promise<UnlistenFn> {
  return listen<OverlayPayload>('bouncer://overlay', (e) => cb(e.payload))
}
