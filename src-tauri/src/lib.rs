mod github;
mod state;

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::menu::{CheckMenuItem, CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{
    AppHandle, Emitter, Manager, Monitor, PhysicalPosition, PhysicalSize, Position, WebviewUrl,
    WebviewWindow, WebviewWindowBuilder, WindowEvent, Wry,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_store::StoreExt;

use state::{
    AppConfig, AppState, StreakStatus, CONFIG_STORE_PATH, DEFAULT_POLL_INTERVAL_MINUTES,
    KEY_AUTO_START, KEY_GHOST_MODE, KEY_POLL_INTERVAL_MINUTES, KEY_WINDOW_POSITION,
};

const DEFAULT_MARGIN_PX: i32 = 16;
const POSITION_SAVE_DEBOUNCE_MS: u64 = 300;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct WindowPosition {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WorkArea {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

struct GhostModeState {
    enabled: Mutex<bool>,
    menu_item: Mutex<Option<CheckMenuItem<Wry>>>,
}

impl WorkArea {
    fn from_monitor(monitor: &Monitor) -> Self {
        let rect = monitor.work_area();
        Self {
            x: rect.position.x,
            y: rect.position.y,
            width: rect.size.width as i32,
            height: rect.size.height as i32,
        }
    }

    fn contains_point(&self, pos: WindowPosition) -> bool {
        pos.x >= self.x
            && pos.x < self.x + self.width
            && pos.y >= self.y
            && pos.y < self.y + self.height
    }
}

/// Clamp a window top-left coordinate so the entire window stays inside `area`.
pub fn clamp_to_work_area(
    pos: WindowPosition,
    win_w: i32,
    win_h: i32,
    area: WorkArea,
) -> WindowPosition {
    let max_x = (area.x + area.width - win_w).max(area.x);
    let max_y = (area.y + area.height - win_h).max(area.y);
    WindowPosition {
        x: pos.x.clamp(area.x, max_x),
        y: pos.y.clamp(area.y, max_y),
    }
}

fn default_bottom_right_position(win_w: i32, win_h: i32, area: WorkArea) -> WindowPosition {
    let candidate = WindowPosition {
        x: area.x + area.width - win_w - DEFAULT_MARGIN_PX,
        y: area.y + area.height - win_h - DEFAULT_MARGIN_PX,
    };
    clamp_to_work_area(candidate, win_w, win_h, area)
}

fn load_window_position(app: &AppHandle) -> Option<WindowPosition> {
    let store = app.store(CONFIG_STORE_PATH).ok()?;
    let value = store.get(KEY_WINDOW_POSITION)?;
    serde_json::from_value::<WindowPosition>(value).ok()
}

fn save_window_position(app: &AppHandle, pos: WindowPosition) {
    if let Ok(store) = app.store(CONFIG_STORE_PATH) {
        if let Ok(value) = serde_json::to_value(pos) {
            store.set(KEY_WINDOW_POSITION, value);
            let _ = store.save();
        }
    }
}

fn sync_autostart(app: &AppHandle, enabled: bool) {
    let autolaunch = app.autolaunch();
    let currently_enabled = autolaunch.is_enabled().unwrap_or(false);
    if enabled && !currently_enabled {
        let _ = autolaunch.enable();
    } else if !enabled && currently_enabled {
        let _ = autolaunch.disable();
    }
}

fn ensure_default_config_and_autostart(app: &AppHandle) {
    let mut should_autostart = true;

    if let Ok(store) = app.store(CONFIG_STORE_PATH) {
        let mut changed = false;

        match store.get(KEY_AUTO_START).and_then(|v| v.as_bool()) {
            Some(configured) => should_autostart = configured,
            None => {
                store.set(KEY_AUTO_START, serde_json::json!(true));
                changed = true;
            }
        }

        if store.get(KEY_POLL_INTERVAL_MINUTES).and_then(|v| v.as_u64()).is_none() {
            store.set(
                KEY_POLL_INTERVAL_MINUTES,
                serde_json::json!(DEFAULT_POLL_INTERVAL_MINUTES),
            );
            changed = true;
        }

        // Always start interactive on launch so the user cannot stay locked out by Ghost Mode.
        if store.get(KEY_GHOST_MODE).and_then(|v| v.as_bool()) != Some(false) {
            store.set(KEY_GHOST_MODE, serde_json::json!(false));
            changed = true;
        }

        if changed {
            let _ = store.save();
        }
    }

    sync_autostart(app, should_autostart);
}

fn resolve_target_position(window: &WebviewWindow, saved: Option<WindowPosition>) -> Option<WindowPosition> {
    let size = window
        .outer_size()
        .unwrap_or_else(|_| PhysicalSize::new(160, 180));
    let win_w = size.width as i32;
    let win_h = size.height as i32;

    let monitors = window.available_monitors().unwrap_or_default();
    let primary = window
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| monitors.first().cloned());

    if let Some(saved_pos) = saved {
        let matching_monitor = monitors
            .iter()
            .find(|m| WorkArea::from_monitor(m).contains_point(saved_pos))
            .or(primary.as_ref());

        if let Some(monitor) = matching_monitor {
            let area = WorkArea::from_monitor(monitor);
            return Some(clamp_to_work_area(saved_pos, win_w, win_h, area));
        }
    }

    primary.map(|monitor| default_bottom_right_position(win_w, win_h, WorkArea::from_monitor(&monitor)))
}

/// Restore and clamp the hidden main window's saved position before first paint.
///
/// Window configuration rationale (`src-tauri/tauri.conf.json`):
/// - `width: 160`, `height: 180`, `resizable: false`: tight bounding box around the pet + hover bubble; never a fullscreen overlay.
/// - `transparent: true`, `decorations: false`, `shadow: false`: frameless transparent overlay without OS drop-shadow artifacts.
/// - `alwaysOnTop: true`, `skipTaskbar: true`: ambient desktop companion with zero Windows Taskbar or Alt+Tab footprint.
/// - `visible: false`: keeps the window hidden until the frontend completes first paint (`show_main_window`) to prevent a white flash.
/// - `noRedirectionBitmap: true` (Windows): sets `WS_EX_NOREDIRECTIONBITMAP` to avoid DWM pre-paint white/black flashes on transparent WebView2 surfaces.
/// - `macOSPrivateApi: true` + `visibleOnAllWorkspaces: true` (macOS): enables NSWindow transparency and keeps the pet visible across Spaces.
fn restore_window_position(window: &WebviewWindow, app: &AppHandle) {
    let saved = load_window_position(app);
    if let Some(target) = resolve_target_position(window, saved) {
        let _ = window.set_position(Position::Physical(PhysicalPosition::new(target.x, target.y)));
        save_window_position(app, target);
    }

    #[cfg(target_os = "macos")]
    {
        let _ = window.set_visible_on_all_workspaces(true);
    }
}

fn attach_position_persistence(window: &WebviewWindow, app: &AppHandle) {
    let save_generation = Arc::new(AtomicU64::new(0));
    let app_handle = app.clone();

    window.on_window_event(move |event| {
        if let WindowEvent::Moved(phys_pos) = event {
            let generation = save_generation.fetch_add(1, Ordering::SeqCst) + 1;
            let generation_ref = Arc::clone(&save_generation);
            let handle = app_handle.clone();
            let pos = WindowPosition {
                x: phys_pos.x,
                y: phys_pos.y,
            };

            tauri::async_runtime::spawn(async move {
                tokio::time::sleep(Duration::from_millis(POSITION_SAVE_DEBOUNCE_MS)).await;
                if generation_ref.load(Ordering::SeqCst) == generation {
                    save_window_position(&handle, pos);
                }
            });
        }
    });
}

fn toggle_ghost_mode(app: &AppHandle) {
    let state = app.state::<GhostModeState>();
    let next_ghost_state = {
        let mut guard = state.enabled.lock().expect("ghost mode lock poisoned");
        *guard = !*guard;
        *guard
    };

    if let Some(item) = state
        .menu_item
        .lock()
        .expect("ghost mode menu item lock poisoned")
        .as_ref()
    {
        let _ = item.set_checked(next_ghost_state);
    }

    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_ignore_cursor_events(next_ghost_state);
    }

    if let Ok(store) = app.store(CONFIG_STORE_PATH) {
        store.set(KEY_GHOST_MODE, serde_json::json!(next_ghost_state));
        let _ = store.save();
    }

    let _ = app.emit("ghost-mode-changed", next_ghost_state);
}

/// Extra windows (like Settings) must be created inside async commands/tasks on Windows
/// so WebView2's synchronous UI thread cannot deadlock while spawning a second webview.
async fn show_or_create_settings_window(app: AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("settings") {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    let window = WebviewWindowBuilder::new(
        &app,
        "settings",
        WebviewUrl::App("index.html?view=settings".into()),
    )
    .title("GitHub Streak Pet — Settings")
    .inner_size(420.0, 480.0)
    .resizable(false)
    .maximizable(false)
    .decorations(true)
    .transparent(false)
    .skip_taskbar(false)
    .center()
    .build()
    .map_err(|err| format!("failed to create settings window: {err}"))?;

    let _ = window.show();
    let _ = window.set_focus();
    Ok(())
}

/// Reveals the `main` window after React completes its first paint (prevents startup white flash).
#[tauri::command]
fn show_main_window(app: AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        if !window.is_visible().unwrap_or(false) {
            let _ = window.show();
        }
    }
}

#[tauri::command]
fn get_streak_status(app: AppHandle) -> StreakStatus {
    state::get_cached_status(&app)
}

#[tauri::command]
async fn refresh_streak_now(app: AppHandle) -> StreakStatus {
    state::refresh_streak(&app).await
}

#[tauri::command]
fn get_config(app: AppHandle) -> AppConfig {
    state::load_config(&app)
}

#[tauri::command]
async fn save_config(
    app: AppHandle,
    github_username: String,
    github_token: String,
    poll_interval_minutes: u64,
    auto_start: bool,
) -> Result<StreakStatus, String> {
    let config = AppConfig {
        github_username: github_username.trim().to_string(),
        github_token: github_token.trim().to_string(),
        poll_interval_minutes: state::normalize_poll_interval(poll_interval_minutes),
        auto_start,
    };

    state::save_config_to_store(&app, &config)?;
    sync_autostart(&app, config.auto_start);
    app.state::<AppState>().notify_config_changed();

    Ok(state::refresh_streak(&app).await)
}

#[tauri::command]
async fn open_settings_window(app: AppHandle) -> Result<(), String> {
    show_or_create_settings_window(app).await
}

fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let refresh_item = MenuItemBuilder::with_id("refresh", "Refresh Streak Now").build(app)?;
    let ghost_item = CheckMenuItemBuilder::with_id("ghost_mode", "Toggle Ghost Mode")
        .checked(false)
        .build(app)?;
    let settings_item = MenuItemBuilder::with_id("settings", "Settings...").build(app)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "Quit").build(app)?;

    {
        let ghost_state = app.state::<GhostModeState>();
        let mut menu_guard = ghost_state
            .menu_item
            .lock()
            .expect("ghost mode menu item lock poisoned");
        *menu_guard = Some(ghost_item.clone());
    }

    let menu = MenuBuilder::new(app)
        .items(&[
            &refresh_item,
            &ghost_item,
            &settings_item,
            &separator,
            &quit_item,
        ])
        .build()?;

    let mut tray_builder = TrayIconBuilder::new()
        .tooltip("GitHub Streak Pet")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app_handle, event| match event.id().as_ref() {
            "refresh" => {
                let handle = app_handle.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = state::refresh_streak(&handle).await;
                });
            }
            "ghost_mode" => {
                toggle_ghost_mode(app_handle);
            }
            "settings" => {
                let handle = app_handle.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = show_or_create_settings_window(handle).await;
                });
            }
            "quit" => {
                if let Some(window) = app_handle.get_webview_window("main") {
                    if let Ok(pos) = window.outer_position() {
                        save_window_position(
                            app_handle,
                            WindowPosition { x: pos.x, y: pos.y },
                        );
                    }
                }
                app_handle.exit(0);
            }
            _ => {}
        });

    if let Some(icon) = app.default_window_icon().cloned() {
        tray_builder = tray_builder.icon(icon);
    }

    tray_builder.build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(GhostModeState {
            enabled: Mutex::new(false),
            menu_item: Mutex::new(None),
        })
        .manage(AppState::new())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            show_main_window,
            get_streak_status,
            refresh_streak_now,
            get_config,
            save_config,
            open_settings_window,
        ])
        .setup(|app| {
            let handle = app.handle();
            ensure_default_config_and_autostart(handle);

            if let Some(main_window) = app.get_webview_window("main") {
                restore_window_position(&main_window, handle);
                attach_position_persistence(&main_window, handle);

                // Fallback in case the webview delays signaling first paint.
                let fallback_handle = handle.clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(Duration::from_millis(1500)).await;
                    if let Some(win) = fallback_handle.get_webview_window("main") {
                        if !win.is_visible().unwrap_or(false) {
                            let _ = win.show();
                        }
                    }
                });
            }

            setup_tray(handle)?;
            state::spawn_polling_loop(handle.clone());

            let shortcut_handle = handle.clone();
            tauri::async_runtime::spawn(async move {
                let ghost_shortcut =
                    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyG);
                if let Err(err) = shortcut_handle.global_shortcut().on_shortcut(
                    ghost_shortcut,
                    |app, _shortcut, event| {
                        if event.state() == ShortcutState::Pressed {
                            toggle_ghost_mode(app);
                        }
                    },
                ) {
                    eprintln!("Global shortcut Ctrl+Shift+G unavailable: {err}");
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_in_bounds_position_unchanged() {
        let area = WorkArea {
            x: 0,
            y: 0,
            width: 1920,
            height: 1040,
        };
        let pos = WindowPosition { x: 1680, y: 840 };
        assert_eq!(clamp_to_work_area(pos, 160, 180, area), pos);
    }

    #[test]
    fn clamps_negative_offscreen_position_to_work_area_origin() {
        let area = WorkArea {
            x: 0,
            y: 0,
            width: 1920,
            height: 1040,
        };
        let pos = WindowPosition { x: -500, y: -250 };
        assert_eq!(
            clamp_to_work_area(pos, 160, 180, area),
            WindowPosition { x: 0, y: 0 }
        );
    }

    #[test]
    fn clamps_bottom_right_overflow_within_secondary_monitor() {
        let area = WorkArea {
            x: 1920,
            y: 0,
            width: 1920,
            height: 1040,
        };
        let pos = WindowPosition { x: 5000, y: 2000 };
        assert_eq!(
            clamp_to_work_area(pos, 160, 180, area),
            WindowPosition { x: 3680, y: 860 }
        );
    }

    #[test]
    fn clamps_safely_when_work_area_smaller_than_window() {
        let area = WorkArea {
            x: 10,
            y: 20,
            width: 100,
            height: 120,
        };
        let pos = WindowPosition { x: 500, y: 500 };
        assert_eq!(
            clamp_to_work_area(pos, 160, 180, area),
            WindowPosition { x: 10, y: 20 }
        );
    }
}
