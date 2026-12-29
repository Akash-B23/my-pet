# GitHub Streak Pet

A lightweight, transparent, always-on-top Windows desktop companion built with **Tauri v2**, **React**, **TypeScript**, and **Rust**. It tracks your daily GitHub commit streak in your local timezone and gives calm, peripheral visual cues—with **strictly zero OS notifications, sound alerts, or taskbar clutter**.

---

## Features

- **Zero OS Notifications:** No Windows toast notifications, tray balloon tips, audio alerts, or focus-stealing popups.
- **Compact Transparent Pet (`160x180 px`):** Frameless, always-on-top overlay with `skipTaskbar: true` so it stays out of the Windows Taskbar and `Alt+Tab` switcher.
- **Smooth Drag & Position Memory:** Drag the pet anywhere on screen; its `(x, y)` coordinates persist in `config.json` via `tauri-plugin-store` and clamp cleanly within active monitor work-area bounds on launch.
- **6-State Character Lifecycle:**
  | State | Condition | Behavior |
  | :--- | :--- | :--- |
  | `UNCONFIGURED` | Username or PAT missing | Curious waiting pose; click hover pill or double-click pet to open Settings |
  | `IDLE` | `0` commits today (`06:00 – 16:59` local) | Calm resting pose |
  | `REMINDING` | `0` commits today (`17:00 – 20:59` local) | Alert foot-tapping reminder |
  | `URGENT` | `0` commits today (`21:00 – 05:59` local) | Urgent pacing reminder |
  | `CELEBRATING` | Edge transition `0 -> 1+` commits today | 5-second celebration animation, then transitions to `SLEEPING` |
  | `SLEEPING` | `1+` commits today | Peaceful sleeping pose until local midnight |
- **On-Demand Hover Pill:** Hidden while idle; hovering reveals your streak summary (`🔥 14d • 0/1 today • 4h left` or `Safe!`).
- **Ghost Mode (`Ctrl+Shift+G` or Tray Menu):** Switches the pet to `30%` opacity and enables cursor click-through (`setIgnoreCursorEvents`) while you work underneath it.
- **GitHub GraphQL Engine (Local Timezone):** Uses GitHub's GraphQL v4 `contributionsCollection` API and your OS local timezone (`chrono::Local`), polling every 15 minutes by default and degrading gracefully to `offline` / `error` states.
- **Launch on Startup:** Enabled by default via `tauri-plugin-autostart` and toggleable in Settings.

---

## Tech Stack

- **Desktop Shell & Backend:** Tauri v2 (Rust), `reqwest`, `chrono`, `tokio`, `tauri-plugin-store`, `tauri-plugin-autostart`, `tauri-plugin-global-shortcut`
- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS v4

---

## Prerequisites (Building from Source on Windows 10/11)

1. **Node.js** (v18+ / v22+ recommended) & **npm**
2. **Rust toolchain** (`rustup`, `rustc`, `cargo`)
3. **Microsoft C++ Build Tools** (Visual Studio 2022 Build Tools with *Desktop development with C++* & Windows 10/11 SDK)
4. **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11 and most Windows 10 systems)

---

## Getting Started

### 1. Install dependencies

```powershell
npm install
```

> **PowerShell tip:** If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` (for example, `npm.cmd install`, `npm.cmd run build`, `npm.cmd run tauri dev`).

### 2. Run in development mode

```powershell
npm run tauri dev
```

In development mode (`tauri dev`), a compact `LIVE | U | I | R | ! | C | S` bar appears at the bottom of the pet so you can preview all 6 states without waiting for time-of-day transitions. This bar is automatically excluded from release builds.

### 3. Build a release installer

```powershell
npm run tauri build
```

Release installers (`.msi` / NSIS `.exe`) are generated under `src-tauri/target/release/bundle/`.

---

## GitHub Setup & Usage

1. Create a **GitHub Fine-grained Personal Access Token (PAT)** (or classic token with `read:user` / public read-only access—no repository write scopes are needed).
2. Right-click the **GitHub Streak Pet** icon in the Windows System Tray and select **Settings...** (or double-click the pet while `UNCONFIGURED`).
3. Enter your **GitHub Username** and **Personal Access Token**, adjust the **Poll Interval** (default `15` minutes) and **Launch on Windows startup**, and click **Save & Test**.

### Controls

- **Drag pet:** Move anywhere on screen (position is saved automatically).
- **Hover pet:** Reveal the compact streak status pill.
- **Tray right-click menu:**
  - `Refresh Streak Now` — Poll GitHub immediately.
  - `Toggle Ghost Mode` — Toggle 30% opacity + click-through.
  - `Settings...` — Open the Settings window.
  - `Quit` — Save final window position and exit.
- **`Ctrl+Shift+G`:** Global shortcut to toggle Ghost Mode on/off.

---

## Verification & Tests

Run backend unit tests and frontend typecheck/bundle build:

```powershell
# Rust checks & unit tests (local timezone math, streak calculation, monitor bounds clamping)
cd src-tauri
cargo check
cargo test

# Frontend TypeScript & Vite build
cd ..
npm run build
```

### Testing (Windows & macOS)

Always test **both** `npm run tauri dev` **and** the packaged build (`npm run tauri build`) on both Windows and macOS, because transparent window composition, pre-paint reveal (`visible: false` + `noRedirectionBitmap` / `macOSPrivateApi`), and `visibleOnAllWorkspaces` can behave differently after bundling.

---

## Project Structure

```text
my-pet/
├── src/
│   ├── App.tsx                 # 160x180 transparent pet overlay
│   ├── SettingsApp.tsx         # Framed Settings window (?view=settings)
│   ├── main.tsx                # View router & root mount
│   ├── components/
│   │   ├── PetSprite.tsx       # State-driven SVG sprite renderer
│   │   └── HoverPill.tsx       # Hover status pill
│   ├── hooks/
│   │   └── useStreakState.ts   # 6-state FSM & backend event listener
│   ├── assets/sprites/         # Modular per-state SVG assets
│   └── styles/pet.css          # Transparent overlay + keyframe animations
└── src-tauri/
    ├── tauri.conf.json         # Window bounds (160x180), transparency, skipTaskbar
    ├── capabilities/           # Least-privilege Tauri v2 window permissions
    └── src/
        ├── lib.rs              # Tray menu, autostart, Ghost Mode, IPC commands
        ├── github.rs           # GitHub GraphQL client & local streak math
        └── state.rs            # Shared config store & 15-min polling loop
```

---

## Privacy & Security

- Your GitHub PAT is stored locally in your Windows user app-data directory via `tauri-plugin-store` (`config.json`) and is never logged or hardcoded in the repository.
- Contribution counts are fetched strictly from GitHub's official GraphQL API (`https://api.github.com/graphql`).
