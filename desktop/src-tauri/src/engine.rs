// Blocker engine. New model: when a blocked app activates, Bouncer force-quits
// it immediately and brings the dashboard window to the front to host the gate.
// Passing the gate stores a one-shot "pending grant" and relaunches the app.

use crate::macos::{idle, launch, terminate, workspace};
use crate::state;
use crate::types::{BlockMode, OverlayPayload, OverlayReason};
use anyhow::Result;
use chrono::{Datelike, Local, TimeZone, Timelike};
use once_cell::sync::OnceCell;
use parking_lot::Mutex;
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};
use tokio::time::{interval, sleep, Duration};

const POLL_MS: u64 = 250;
const FLUSH_INTERVAL_SEC: u64 = 15;
const IDLE_THRESHOLD_SEC: f64 = 60.0;
const SUSPICIOUS_GAP_MS: u128 = 2 * 60 * 1000;
const OWN_BUNDLE_ID: &str = "com.bouncer.app";
const DASHBOARD_LABEL: &str = "dashboard";
const PENDING_GRANT_TTL_SEC: u64 = 60;

#[derive(Default)]
struct Inner {
    /// Currently-tracking session, if any.
    active: Option<ActiveSession>,
    /// pid -> bundle_id. Reactivation of the same PID does not re-prompt.
    grants: HashMap<i32, String>,
    /// One-shot tickets: bundle_id -> when the grant was issued. The next
    /// activation of this bundle within the TTL consumes the ticket.
    pending_grants: HashMap<String, Instant>,
    last_bundle: Option<String>,
    last_date: Option<String>,
    overlay_payload: Option<OverlayPayload>,
}

struct ActiveSession {
    bundle_id: String,
    #[allow(dead_code)]
    pid: i32,
    started_at_ms: u128,
}

static ENGINE: OnceCell<Arc<Mutex<Inner>>> = OnceCell::new();

fn engine() -> &'static Arc<Mutex<Inner>> {
    ENGINE.get().expect("engine::start must be called first")
}

fn now_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

fn current_date_key() -> String {
    let settings = state::read(|s| s.settings.clone());
    current_date_key_with(&settings)
}

fn current_date_key_with(settings: &crate::types::Settings) -> String {
    let now = Local::now();
    let shifted = now - chrono::Duration::minutes(settings.reset_time_minutes as i64);
    format!(
        "{:04}-{:02}-{:02}",
        shifted.year(),
        shifted.month(),
        shifted.day()
    )
}

fn seconds_until_next_reset() -> i64 {
    let settings = state::read(|s| s.settings.clone());
    let now = Local::now();
    let today_midnight = Local
        .with_ymd_and_hms(now.year(), now.month(), now.day(), 0, 0, 0)
        .single()
        .unwrap_or_else(|| now.with_hour(0).unwrap());
    let mut target =
        today_midnight + chrono::Duration::minutes(settings.reset_time_minutes as i64);
    if target <= now {
        target += chrono::Duration::days(1);
    }
    (target - now).num_seconds().max(60)
}

pub fn start(app: AppHandle) {
    let _ = ENGINE.set(Arc::new(Mutex::new(Inner::default())));
    {
        let mut inner = engine().lock();
        inner.last_date = Some(current_date_key());
    }

    let h1 = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut tick = interval(Duration::from_millis(POLL_MS));
        loop {
            tick.tick().await;
            poll_once(&h1).await;
        }
    });

    let h2 = app.clone();
    tauri::async_runtime::spawn(async move {
        let mut tick = interval(Duration::from_secs(FLUSH_INTERVAL_SEC));
        loop {
            tick.tick().await;
            flush_elapsed();
            check_expiries(&h2).await;
            evict_stale_pending();
            handle_date_rollover();
        }
    });

    let h3 = app.clone();
    tauri::async_runtime::spawn(async move {
        loop {
            let wait = seconds_until_next_reset().max(60) as u64;
            sleep(Duration::from_secs(wait)).await;
            do_daily_reset(&h3).await;
        }
    });

    log::info!("engine started");
}

async fn poll_once(app: &AppHandle) {
    if idle::system_idle_seconds() > IDLE_THRESHOLD_SEC {
        flush_elapsed();
        clear_active();
        return;
    }

    let fm = workspace::frontmost();
    let bundle_id = fm.as_ref().map(|f| f.bundle_id.clone());
    let prev = {
        let inner = engine().lock();
        inner.last_bundle.clone()
    };
    if bundle_id == prev {
        return;
    }
    {
        let mut inner = engine().lock();
        inner.last_bundle = bundle_id.clone();
    }
    handle_frontmost_change(app, fm).await;
}

async fn handle_frontmost_change(app: &AppHandle, fm: Option<workspace::FrontmostApp>) {
    flush_elapsed();

    let Some(fm) = fm else {
        clear_active();
        return;
    };

    if fm.bundle_id == OWN_BUNDLE_ID {
        clear_active();
        return;
    }

    let rule = state::read(|s| s.apps.get(&fm.bundle_id).cloned());
    let Some(rule) = rule else {
        clear_active();
        return;
    };
    if !rule.enabled {
        clear_active();
        return;
    }

    match rule.mode {
        BlockMode::Blocked => {
            // No appeal, no gate-with-continue. Kill + show "blocked" panel.
            terminate::terminate_by_pid(fm.pid);
            let payload = OverlayPayload {
                reason: OverlayReason::Blocked,
                bundle_id: rule.bundle_id.clone(),
                app_name: rule.name.clone(),
                pid: Some(fm.pid),
                icon_data_url: rule.icon_data_url.clone(),
                used_seconds: None,
                remaining_seconds: None,
                daily_limit_minutes: None,
                warning_percent: None,
            };
            show_bouncer_gate(app, payload).await;
            clear_active();
        }
        BlockMode::Limited => {
            let date = current_date_key();
            let used = state::read(|s| {
                s.usage
                    .get(&date)
                    .and_then(|m| m.get(&fm.bundle_id))
                    .copied()
                    .unwrap_or(0)
            });
            let limit_sec = (rule.daily_limit_minutes as u64) * 60;

            if used >= limit_sec {
                terminate::terminate_by_pid(fm.pid);
                let payload = OverlayPayload {
                    reason: OverlayReason::Expired,
                    bundle_id: rule.bundle_id.clone(),
                    app_name: rule.name.clone(),
                    pid: Some(fm.pid),
                    icon_data_url: rule.icon_data_url.clone(),
                    used_seconds: Some(used),
                    remaining_seconds: Some(0),
                    daily_limit_minutes: Some(rule.daily_limit_minutes),
                    warning_percent: None,
                };
                show_bouncer_gate(app, payload).await;
                clear_active();
                return;
            }

            // 1. Pending one-shot ticket (issued moments ago when user passed the gate)?
            if consume_pending_grant(&rule.bundle_id) {
                log::info!(
                    "consumed pending grant for {} (pid {})",
                    rule.bundle_id,
                    fm.pid
                );
                {
                    let mut inner = engine().lock();
                    inner.grants.insert(fm.pid, rule.bundle_id.clone());
                }
                start_active(&rule.bundle_id, fm.pid);
                return;
            }

            // 2. Already-granted PID (same launch reactivating)?
            let granted = {
                let inner = engine().lock();
                inner
                    .grants
                    .get(&fm.pid)
                    .map(|b| b == &rule.bundle_id)
                    .unwrap_or(false)
            };
            if granted {
                start_active(&rule.bundle_id, fm.pid);
                return;
            }

            // 3. New launch with no ticket — kill and gate.
            terminate::terminate_by_pid(fm.pid);
            let payload = OverlayPayload {
                reason: OverlayReason::Limited,
                bundle_id: rule.bundle_id.clone(),
                app_name: rule.name.clone(),
                pid: Some(fm.pid),
                icon_data_url: rule.icon_data_url.clone(),
                used_seconds: Some(used),
                remaining_seconds: Some(limit_sec.saturating_sub(used)),
                daily_limit_minutes: Some(rule.daily_limit_minutes),
                warning_percent: None,
            };
            show_bouncer_gate(app, payload).await;
            clear_active();
        }
    }
}

fn start_active(bundle_id: &str, pid: i32) {
    let mut inner = engine().lock();
    inner.active = Some(ActiveSession {
        bundle_id: bundle_id.into(),
        pid,
        started_at_ms: now_ms(),
    });
}

fn clear_active() {
    let mut inner = engine().lock();
    inner.active = None;
}

fn consume_pending_grant(bundle_id: &str) -> bool {
    let mut inner = engine().lock();
    if let Some(when) = inner.pending_grants.remove(bundle_id) {
        if when.elapsed().as_secs() < PENDING_GRANT_TTL_SEC {
            return true;
        }
    }
    false
}

fn evict_stale_pending() {
    let mut inner = engine().lock();
    inner
        .pending_grants
        .retain(|_, when| when.elapsed().as_secs() < PENDING_GRANT_TTL_SEC);
}

fn flush_elapsed() {
    let session_data = {
        let mut inner = engine().lock();
        let Some(session) = inner.active.as_mut() else {
            return;
        };
        let now = now_ms();
        let gap = now.saturating_sub(session.started_at_ms);
        if gap == 0 {
            return;
        }
        let delta_sec = if gap > SUSPICIOUS_GAP_MS {
            0
        } else {
            (gap / 1000) as u64
        };
        session.started_at_ms = now;
        (session.bundle_id.clone(), delta_sec)
    };
    let (bundle, delta_sec) = session_data;
    if delta_sec == 0 {
        return;
    }
    let date = current_date_key();
    state::write(|s| {
        let entry = s.usage.entry(date.clone()).or_default();
        *entry.entry(bundle.clone()).or_insert(0) += delta_sec;
    });
    maybe_fire_warning(&bundle);
}

fn maybe_fire_warning(bundle_id: &str) {
    let (settings, rule, used) = state::read(|s| {
        let settings = s.settings.clone();
        let rule = s.apps.get(bundle_id).cloned();
        let date = current_date_key_with(&settings);
        let used = s
            .usage
            .get(&date)
            .and_then(|m| m.get(bundle_id))
            .copied()
            .unwrap_or(0);
        (settings, rule, used)
    });
    let Some(rule) = rule else { return };
    if rule.mode != BlockMode::Limited {
        return;
    }
    let limit_sec = (rule.daily_limit_minutes as u64) * 60;
    if limit_sec == 0 {
        return;
    }
    let percent = ((used as f64 / limit_sec as f64) * 100.0).floor() as u32;
    let step = settings.warning_interval_percent.max(1);
    let date = current_date_key();
    let last = state::read(|s| {
        s.warnings
            .get(&date)
            .and_then(|m| m.get(bundle_id))
            .copied()
            .unwrap_or(0)
    });
    let next_threshold = (last / step) * step + step;
    if percent >= next_threshold && next_threshold > 0 && next_threshold < 100 {
        state::write(|s| {
            let m = s.warnings.entry(date.clone()).or_default();
            m.insert(bundle_id.to_string(), next_threshold);
        });
        let payload = OverlayPayload {
            reason: if next_threshold >= 90 {
                OverlayReason::WarningFinal
            } else {
                OverlayReason::Warning
            },
            bundle_id: rule.bundle_id.clone(),
            app_name: rule.name.clone(),
            pid: None,
            icon_data_url: rule.icon_data_url.clone(),
            used_seconds: Some(used),
            remaining_seconds: Some(limit_sec.saturating_sub(used)),
            daily_limit_minutes: Some(rule.daily_limit_minutes),
            warning_percent: Some(next_threshold),
        };
        // Pause tracking while the user decides.
        clear_active();
        let app = state::handle().clone();
        tauri::async_runtime::spawn(async move {
            // Warnings don't force-quit — the app stays running underneath.
            show_bouncer_gate(&app, payload).await;
        });
    }
}

async fn check_expiries(app: &AppHandle) {
    let limited_apps = state::read(|s| {
        s.apps
            .values()
            .filter(|a| a.enabled && a.mode == BlockMode::Limited)
            .cloned()
            .collect::<Vec<_>>()
    });
    let date = current_date_key();
    for rule in limited_apps {
        let used = state::read(|s| {
            s.usage
                .get(&date)
                .and_then(|m| m.get(&rule.bundle_id))
                .copied()
                .unwrap_or(0)
        });
        let limit_sec = (rule.daily_limit_minutes as u64) * 60;
        if used >= limit_sec {
            expire(app, &rule).await;
        }
    }
}

async fn expire(app: &AppHandle, rule: &crate::types::BlockedApp) {
    log::info!("expiring {} (budget spent)", rule.bundle_id);
    {
        let mut inner = engine().lock();
        inner.grants.retain(|_, b| b != &rule.bundle_id);
        inner.pending_grants.remove(&rule.bundle_id);
        inner.active = None;
    }
    terminate::terminate_by_bundle_id(&rule.bundle_id);
    let payload = OverlayPayload {
        reason: OverlayReason::Expired,
        bundle_id: rule.bundle_id.clone(),
        app_name: rule.name.clone(),
        pid: None,
        icon_data_url: rule.icon_data_url.clone(),
        used_seconds: Some((rule.daily_limit_minutes as u64) * 60),
        remaining_seconds: Some(0),
        daily_limit_minutes: Some(rule.daily_limit_minutes),
        warning_percent: None,
    };
    show_bouncer_gate(app, payload).await;
}

fn handle_date_rollover() {
    let new_date = current_date_key();
    let prev = {
        let mut inner = engine().lock();
        let prev = inner.last_date.clone();
        inner.last_date = Some(new_date.clone());
        prev
    };
    if let Some(prev) = prev {
        if prev != new_date {
            let mut inner = engine().lock();
            inner.grants.clear();
            inner.pending_grants.clear();
        }
    }
}

async fn do_daily_reset(_app: &AppHandle) {
    log::info!("daily reset fired");
    handle_date_rollover();
}

/// Brings the Bouncer dashboard to the front and emits the gate payload. The
/// React side flips into gate mode while the payload is set.
async fn show_bouncer_gate(app: &AppHandle, payload: OverlayPayload) {
    {
        let mut inner = engine().lock();
        inner.overlay_payload = Some(payload.clone());
    }
    if let Err(e) = show_dashboard(app).await {
        log::warn!("show_dashboard failed: {e:?}");
    }
    if let Err(e) = app.emit("bouncer://overlay", &payload) {
        log::warn!("emit overlay payload failed: {e:?}");
    }
}

async fn show_dashboard(app: &AppHandle) -> Result<()> {
    let handle = app.clone();
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.run_on_main_thread(move || {
        let result: Result<(), String> = (|| {
            launch::activate_self();
            let w = handle
                .get_webview_window(DASHBOARD_LABEL)
                .ok_or_else(|| "dashboard window missing".to_string())?;
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_always_on_top(true);
            let _ = w.set_focus();
            Ok(())
        })();
        let _ = tx.send(result);
    })
    .map_err(|e| anyhow::anyhow!("run_on_main_thread: {e:?}"))?;
    match rx.await {
        Ok(Ok(())) => Ok(()),
        Ok(Err(e)) => Err(anyhow::anyhow!(e)),
        Err(e) => Err(anyhow::anyhow!("oneshot recv: {e:?}")),
    }
}

fn hide_dashboard_window(app: &AppHandle) {
    let app2 = app.clone();
    let _ = app.run_on_main_thread(move || {
        if let Some(w) = app2.get_webview_window(DASHBOARD_LABEL) {
            let _ = w.set_always_on_top(false);
            let _ = w.hide();
        }
    });
}

pub fn current_overlay_payload() -> Option<OverlayPayload> {
    let inner = engine().lock();
    inner.overlay_payload.clone()
}

/// Called when the user passes the gate. Issue a one-shot pending grant, then
/// relaunch the blocked app and step out of the way.
pub fn record_grant(app: &AppHandle, bundle_id: &str, _pid: Option<i32>) {
    {
        let mut inner = engine().lock();
        inner
            .pending_grants
            .insert(bundle_id.to_string(), Instant::now());
        inner.overlay_payload = None;
    }
    hide_dashboard_window(app);
    let bundle = bundle_id.to_string();
    tauri::async_runtime::spawn(async move {
        // Tiny delay so the dashboard finishes hiding before the relaunched app activates.
        tokio::time::sleep(Duration::from_millis(120)).await;
        if !launch::launch_by_bundle_id(&bundle) {
            log::warn!("launch failed for bundle {bundle}");
        }
    });
}

/// Called when the user cancels at any step. The blocked app was already
/// killed before the gate appeared; this is just defense-in-depth.
pub fn cancel_session(app: &AppHandle, bundle_id: &str, pid: Option<i32>) {
    {
        let mut inner = engine().lock();
        inner.overlay_payload = None;
        inner.pending_grants.remove(bundle_id);
        if let Some(pid) = pid {
            inner.grants.remove(&pid);
        } else {
            inner.grants.retain(|_, b| b != bundle_id);
        }
    }
    if let Some(pid) = pid {
        if !terminate::terminate_by_pid(pid) {
            terminate::terminate_by_bundle_id(bundle_id);
        }
    } else {
        terminate::terminate_by_bundle_id(bundle_id);
    }
    hide_dashboard_window(app);
}

pub fn dismiss_overlay_window(app: &AppHandle) {
    {
        let mut inner = engine().lock();
        inner.overlay_payload = None;
    }
    hide_dashboard_window(app);
}

/// "Yes, keep me here" on a warning. The blocked app is still running; we just
/// step out of the way so the user can refocus it.
pub fn resume_after_warning(app: &AppHandle) {
    {
        let mut inner = engine().lock();
        inner.overlay_payload = None;
    }
    hide_dashboard_window(app);
}

pub fn used_today(bundle_id: &str) -> u64 {
    let date = current_date_key();
    state::read(|s| {
        s.usage
            .get(&date)
            .and_then(|m| m.get(bundle_id))
            .copied()
            .unwrap_or(0)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::NaiveDate;

    #[test]
    fn date_key_format() {
        let s = current_date_key();
        assert!(
            NaiveDate::parse_from_str(&s, "%Y-%m-%d").is_ok(),
            "bad date key: {s}"
        );
    }
}
