mod commands;
mod engine;
mod state;
mod storage;
mod types;

#[cfg(target_os = "macos")]
mod macos;

use tauri::{Manager, WindowEvent};

const AUTOSTART_FLAG: &str = "--autostart";

pub fn run() {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info"))
        .format_timestamp_millis()
        .init();

    let launched_at_login = std::env::args().any(|a| a == AUTOSTART_FLAG);

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(w) = app.get_webview_window("dashboard") {
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![AUTOSTART_FLAG]),
        ))
        .setup(move |app| {
            state::install(app.handle().clone());
            engine::start(app.handle().clone());
            commands::install_tray(app.handle())?;

            // Menu-bar-only app: no dock icon, surviving last-window-close.
            #[cfg(target_os = "macos")]
            {
                let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            }

            // Show dashboard on first run (onboarding) or when launched manually.
            let should_show = state::needs_onboarding() || !launched_at_login;
            if should_show {
                if let Some(w) = app.get_webview_window("dashboard") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            // Closing the dashboard hides it; Bouncer stays alive in the menu bar.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "dashboard" {
                    let _ = window.hide();
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_state,
            commands::list_installed_apps,
            commands::add_app,
            commands::update_app,
            commands::remove_app,
            commands::update_settings,
            commands::grant,
            commands::cancel,
            commands::dismiss_overlay,
            commands::continue_warning,
            commands::quit_app,
            commands::get_overlay_payload,
            commands::set_launch_at_login,
            commands::is_onboarding_needed,
            commands::mark_onboarding_done,
            commands::used_today,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Bouncer");
}
