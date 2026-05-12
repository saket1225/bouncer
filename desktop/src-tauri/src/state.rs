use crate::storage;
use crate::types::{AppState, PersistedState};
use once_cell::sync::OnceCell;
use parking_lot::RwLock;
use std::sync::Arc;
use tauri::{AppHandle, Emitter};

static HANDLE: OnceCell<AppHandle> = OnceCell::new();
static STATE: OnceCell<Arc<RwLock<PersistedState>>> = OnceCell::new();

pub fn install(handle: AppHandle) {
    let _ = HANDLE.set(handle);
    let loaded = storage::load().unwrap_or_else(|e| {
        log::warn!("failed to load persisted state: {e:?} — using defaults");
        PersistedState::default()
    });
    let _ = STATE.set(Arc::new(RwLock::new(loaded)));
}

pub fn handle() -> &'static AppHandle {
    HANDLE.get().expect("state::install must be called first")
}

pub fn store() -> Arc<RwLock<PersistedState>> {
    STATE
        .get()
        .expect("state::install must be called first")
        .clone()
}

pub fn read<F, R>(f: F) -> R
where
    F: FnOnce(&PersistedState) -> R,
{
    let store = store();
    let guard = store.read();
    f(&guard)
}

/// Mutate persistent state, then save + emit to all listeners.
pub fn write<F, R>(f: F) -> R
where
    F: FnOnce(&mut PersistedState) -> R,
{
    let result = {
        let store = store();
        let mut guard = store.write();
        f(&mut guard)
    };
    persist_and_emit();
    result
}

pub fn persist_and_emit() {
    let snapshot = {
        let store = store();
        let guard = store.read();
        guard.clone()
    };
    if let Err(e) = storage::save(&snapshot) {
        log::warn!("failed to save state: {e:?}");
    }
    let payload = AppState {
        apps: snapshot.apps,
        usage: snapshot.usage,
        warnings: snapshot.warnings,
        settings: snapshot.settings,
    };
    if let Some(h) = HANDLE.get() {
        if let Err(e) = h.emit("bouncer://state", &payload) {
            log::warn!("emit state failed: {e:?}");
        }
    }
}

pub fn snapshot() -> AppState {
    let store = store();
    let guard = store.read();
    AppState {
        apps: guard.apps.clone(),
        usage: guard.usage.clone(),
        warnings: guard.warnings.clone(),
        settings: guard.settings.clone(),
    }
}

pub fn needs_onboarding() -> bool {
    let store = store();
    let guard = store.read();
    !guard.onboarded
}
