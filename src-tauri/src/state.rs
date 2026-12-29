use std::fmt;
use std::sync::{Arc, RwLock};
use std::time::Duration;

use chrono::{Local, NaiveDate};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_store::StoreExt;
use tokio::sync::{Mutex, Notify};

use crate::github::{self, FetchError};

pub const CONFIG_STORE_PATH: &str = "config.json";
pub const KEY_WINDOW_POSITION: &str = "windowPosition";
pub const KEY_AUTO_START: &str = "autoStart";
pub const KEY_GHOST_MODE: &str = "ghostMode";
pub const KEY_GITHUB_USERNAME: &str = "githubUsername";
pub const KEY_GITHUB_TOKEN: &str = "githubToken";
pub const KEY_POLL_INTERVAL_MINUTES: &str = "pollIntervalMinutes";

pub const DEFAULT_POLL_INTERVAL_MINUTES: u64 = 15;
pub const MIN_POLL_INTERVAL_MINUTES: u64 = 1;
pub const MAX_POLL_INTERVAL_MINUTES: u64 = 1440;

pub const EVENT_STREAK_UPDATED: &str = "streak-updated";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct StreakStatus {
    pub commits_today: u32,
    pub current_streak: u32,
    pub hours_left_today: u32,
    pub last_updated_iso: String,
    pub status: String,
}

#[derive(Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub github_username: String,
    pub github_token: String,
    pub poll_interval_minutes: u64,
    pub auto_start: bool,
}

impl fmt::Debug for AppConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("AppConfig")
            .field("github_username", &self.github_username)
            .field("github_token", &"[REDACTED]")
            .field("poll_interval_minutes", &self.poll_interval_minutes)
            .field("auto_start", &self.auto_start)
            .finish()
    }
}

#[derive(Debug, Clone)]
struct CachedStatus {
    status: StreakStatus,
    last_ok_date: Option<NaiveDate>,
}

pub struct AppState {
    http_client: Client,
    cached: RwLock<CachedStatus>,
    refresh_lock: Mutex<()>,
    config_notify: Arc<Notify>,
}

impl AppState {
    pub fn new() -> Self {
        let now = Local::now();
        let initial = StreakStatus {
            commits_today: 0,
            current_streak: 0,
            hours_left_today: github::compute_hours_left_today(&now),
            last_updated_iso: now.to_rfc3339(),
            status: "unconfigured".to_string(),
        };

        Self {
            http_client: github::build_http_client(),
            cached: RwLock::new(CachedStatus {
                status: initial,
                last_ok_date: None,
            }),
            refresh_lock: Mutex::new(()),
            config_notify: Arc::new(Notify::new()),
        }
    }

    pub fn notify_config_changed(&self) {
        self.config_notify.notify_one();
    }
}

pub fn normalize_poll_interval(minutes: u64) -> u64 {
    if minutes == 0 {
        DEFAULT_POLL_INTERVAL_MINUTES
    } else {
        minutes.clamp(MIN_POLL_INTERVAL_MINUTES, MAX_POLL_INTERVAL_MINUTES)
    }
}

pub fn load_config(app: &AppHandle) -> AppConfig {
    let mut config = AppConfig {
        github_username: String::new(),
        github_token: String::new(),
        poll_interval_minutes: DEFAULT_POLL_INTERVAL_MINUTES,
        auto_start: true,
    };

    if let Ok(store) = app.store(CONFIG_STORE_PATH) {
        if let Some(username) = store.get(KEY_GITHUB_USERNAME).and_then(|v| v.as_str().map(str::to_string)) {
            config.github_username = username;
        }
        if let Some(token) = store.get(KEY_GITHUB_TOKEN).and_then(|v| v.as_str().map(str::to_string)) {
            config.github_token = token;
        }
        if let Some(interval) = store.get(KEY_POLL_INTERVAL_MINUTES).and_then(|v| v.as_u64()) {
            config.poll_interval_minutes = normalize_poll_interval(interval);
        }
        if let Some(auto_start) = store.get(KEY_AUTO_START).and_then(|v| v.as_bool()) {
            config.auto_start = auto_start;
        }
    }

    config
}

pub fn save_config_to_store(app: &AppHandle, config: &AppConfig) -> Result<(), String> {
    let store = app
        .store(CONFIG_STORE_PATH)
        .map_err(|err| format!("failed to open config store: {err}"))?;

    store.set(
        KEY_GITHUB_USERNAME,
        serde_json::json!(config.github_username.trim()),
    );
    store.set(
        KEY_GITHUB_TOKEN,
        serde_json::json!(config.github_token.trim()),
    );
    store.set(
        KEY_POLL_INTERVAL_MINUTES,
        serde_json::json!(normalize_poll_interval(config.poll_interval_minutes)),
    );
    store.set(KEY_AUTO_START, serde_json::json!(config.auto_start));

    store
        .save()
        .map_err(|err| format!("failed to persist config store: {err}"))
}

pub fn get_cached_status(app: &AppHandle) -> StreakStatus {
    let state = app.state::<AppState>();
    let now = Local::now();
    let guard = state.cached.read().expect("streak status lock poisoned");
    let mut status = guard.status.clone();
    status.hours_left_today = github::compute_hours_left_today(&now);
    status
}

pub async fn refresh_streak(app: &AppHandle) -> StreakStatus {
    let state = app.state::<AppState>();
    let _refresh_guard = state.refresh_lock.lock().await;

    let config = load_config(app);
    let now = Local::now();
    let today = now.date_naive();
    let hours_left_today = github::compute_hours_left_today(&now);

    let next_status = if config.github_username.trim().is_empty()
        || config.github_token.trim().is_empty()
    {
        let status = StreakStatus {
            commits_today: 0,
            current_streak: 0,
            hours_left_today,
            last_updated_iso: now.to_rfc3339(),
            status: "unconfigured".to_string(),
        };
        let mut guard = state.cached.write().expect("streak status lock poisoned");
        guard.status = status.clone();
        guard.last_ok_date = None;
        status
    } else {
        match github::fetch_streak(
            &state.http_client,
            &config.github_username,
            &config.github_token,
        )
        .await
        {
            Ok(metrics) => {
                let status = StreakStatus {
                    commits_today: metrics.commits_today,
                    current_streak: metrics.current_streak,
                    hours_left_today: metrics.hours_left_today,
                    last_updated_iso: metrics.last_updated_iso,
                    status: "ok".to_string(),
                };
                let mut guard = state.cached.write().expect("streak status lock poisoned");
                guard.status = status.clone();
                guard.last_ok_date = Some(metrics.local_date);
                status
            }
            Err(FetchError::Unconfigured) => {
                let status = StreakStatus {
                    commits_today: 0,
                    current_streak: 0,
                    hours_left_today,
                    last_updated_iso: now.to_rfc3339(),
                    status: "unconfigured".to_string(),
                };
                let mut guard = state.cached.write().expect("streak status lock poisoned");
                guard.status = status.clone();
                guard.last_ok_date = None;
                status
            }
            Err(err) => {
                let status_label = match err {
                    FetchError::Offline(_) => "offline",
                    FetchError::ApiError(_) => "error",
                    FetchError::Unconfigured => "unconfigured",
                };
                let mut guard = state.cached.write().expect("streak status lock poisoned");
                let same_local_day = guard.last_ok_date == Some(today);
                let (commits_today, current_streak) = if same_local_day {
                    (guard.status.commits_today, guard.status.current_streak)
                } else {
                    (0, 0)
                };
                let status = StreakStatus {
                    commits_today,
                    current_streak,
                    hours_left_today,
                    last_updated_iso: now.to_rfc3339(),
                    status: status_label.to_string(),
                };
                guard.status = status.clone();
                status
            }
        }
    };

    let _ = app.emit(EVENT_STREAK_UPDATED, &next_status);
    next_status
}

pub fn spawn_polling_loop(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        // Initial fetch immediately on startup so the pet gets live status without waiting 15 minutes.
        let _ = refresh_streak(&app).await;

        let notify = {
            let state = app.state::<AppState>();
            Arc::clone(&state.config_notify)
        };

        loop {
            let interval_mins = normalize_poll_interval(load_config(&app).poll_interval_minutes);
            let sleep = tokio::time::sleep(Duration::from_secs(interval_mins * 60));

            tokio::select! {
                _ = sleep => {
                    let _ = refresh_streak(&app).await;
                }
                _ = notify.notified() => {
                    // Config updated; restart loop with updated poll interval.
                }
            }
        }
    });
}
