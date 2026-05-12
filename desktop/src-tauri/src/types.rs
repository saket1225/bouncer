// Mirrors src/shared/types.ts. Keep these in sync.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BlockMode {
    Blocked,
    Limited,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BlockedApp {
    pub bundle_id: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_data_url: Option<String>,
    pub mode: BlockMode,
    pub daily_limit_minutes: u32,
    pub enabled: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
    pub created_at: i64,
}

pub type Usage = HashMap<String, HashMap<String, u64>>; // date -> bundle_id -> seconds
pub type Warnings = HashMap<String, HashMap<String, u32>>; // date -> bundle_id -> last percent

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub prompt_count: u32,
    pub reset_time_minutes: u32, // 0..1439
    pub warning_interval_percent: u32, // 5..50, step 5
    pub theme: String,
    pub launch_at_login: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            prompt_count: 7,
            reset_time_minutes: 0,
            warning_interval_percent: 10,
            theme: "dark".into(),
            launch_at_login: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct PersistedState {
    pub apps: HashMap<String, BlockedApp>,
    pub usage: Usage,
    pub warnings: Warnings,
    pub settings: Settings,
    #[serde(default)]
    pub onboarded: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    pub apps: HashMap<String, BlockedApp>,
    pub usage: Usage,
    pub warnings: Warnings,
    pub settings: Settings,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledApp {
    pub bundle_id: String,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon_data_url: Option<String>,
    pub path: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OverlayPayload {
    pub reason: OverlayReason,
    pub bundle_id: String,
    pub app_name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon_data_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub used_seconds: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub remaining_seconds: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub daily_limit_minutes: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub warning_percent: Option<u32>,
}

#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum OverlayReason {
    Blocked,
    Limited,
    Expired,
    Warning,
    WarningFinal,
}
