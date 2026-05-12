use crate::engine;
use crate::state;
use crate::types::{AppState, BlockedApp, InstalledApp, OverlayPayload, Settings};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Runtime};

pub fn install_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;
    let pause_quit_hint = MenuItem::with_id(
        app,
        "quit_hint",
        "Quit Bouncer… (dashboard)",
        true,
        None::<&str>,
    )?;
    let sep = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &sep, &pause_quit_hint])?;

    let _tray = TrayIconBuilder::with_id("bouncer-tray")
        .icon(app.default_window_icon().cloned().unwrap_or_else(|| {
            // Fallback: load the bundled tray icon
            tauri::image::Image::from_bytes(include_bytes!("../icons/tray-icon.png"))
                .expect("tray icon must be valid")
        }))
        .icon_as_template(true)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            match event.id.as_ref() {
                "open_dashboard" | "quit_hint" => {
                    if let Some(w) = app.get_webview_window("dashboard") {
                        let _ = w.show();
                        let _ = w.set_focus();
                    }
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(w) = app.get_webview_window("dashboard") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
        })
        .build(app)?;
    Ok(())
}

#[tauri::command]
pub fn get_state() -> AppState {
    state::snapshot()
}

#[tauri::command]
pub fn list_installed_apps() -> Vec<InstalledApp> {
    #[cfg(target_os = "macos")]
    {
        crate::macos::apps::list_installed().unwrap_or_default()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Vec::new()
    }
}

#[tauri::command]
pub fn add_app(app: BlockedApp) {
    state::write(|s| {
        s.apps.insert(app.bundle_id.clone(), app);
    });
}

#[tauri::command]
pub fn update_app(app: BlockedApp) {
    state::write(|s| {
        s.apps.insert(app.bundle_id.clone(), app);
    });
}

#[tauri::command]
pub fn remove_app(bundle_id: String) {
    state::write(|s| {
        s.apps.remove(&bundle_id);
    });
}

#[tauri::command]
pub fn update_settings(settings: Settings) {
    state::write(|s| {
        s.settings = settings;
    });
}

#[tauri::command]
pub fn grant(app: AppHandle, bundle_id: String, pid: Option<i32>) {
    engine::record_grant(&app, &bundle_id, pid);
}

#[tauri::command]
pub fn cancel(app: AppHandle, bundle_id: String, pid: Option<i32>) {
    engine::cancel_session(&app, &bundle_id, pid);
}

#[tauri::command]
pub fn dismiss_overlay(app: AppHandle) {
    engine::dismiss_overlay_window(&app);
}

#[tauri::command]
pub fn continue_warning(app: AppHandle) {
    engine::resume_after_warning(&app);
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn get_overlay_payload() -> Option<OverlayPayload> {
    engine::current_overlay_payload()
}

#[tauri::command]
pub fn set_launch_at_login(app: AppHandle, enabled: bool) {
    use tauri_plugin_autostart::ManagerExt;
    let manager = app.autolaunch();
    let result = if enabled {
        manager.enable()
    } else {
        manager.disable()
    };
    if let Err(e) = result {
        log::warn!("autolaunch toggle failed: {e:?}");
    }
}

#[tauri::command]
pub fn is_onboarding_needed() -> bool {
    state::needs_onboarding()
}

#[tauri::command]
pub fn mark_onboarding_done() {
    state::write(|s| {
        s.onboarded = true;
    });
}

#[tauri::command]
pub fn used_today(bundle_id: String) -> u64 {
    engine::used_today(&bundle_id)
}
