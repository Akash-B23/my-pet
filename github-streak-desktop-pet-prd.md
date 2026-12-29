# GitHub Streak Desktop Pet — Product Requirements Document (PRD)

* **Target Platform:** Windows 10 / 11 (Desktop)
* **Recommended Stack:** Tauri v2 (Rust backend + React, TypeScript, Vite frontend)
* **Primary Goal:** Build an ultra-lightweight, always-on-top, transparent desktop pet that launches automatically when the laptop turns on and visually reminds the user to push GitHub commits—with strictly zero OS notifications.

---

## 1. Product Overview & Problem Statement

Developers striving to maintain a consistent daily GitHub commit streak frequently lose track of time during deep focus and risk forfeiting their streaks before midnight. Standard reminders—such as operating system toast notifications, calendar alarms, or email alerts—induce notification fatigue, break cognitive flow, and are routinely dismissed or muted.

### Solution Architecture

A minimal, expressive desktop companion positioned unobtrusively on the screen (such as docked directly above the Windows taskbar). Its posture, animation profile, and facial expression subtly evolve throughout the day based on the presence of local contributions on GitHub. By leveraging peripheral ambient awareness instead of active system interruptions, the pet provides a calm, actionable status indicator.

---

## 2. Core Design Principles & Negative Constraints

To ensure zero interference with daily developer workflows and circumvent common Win32 transparent window issues, the application **MUST** adhere to the following constraints:

* **Zero OS Notifications:** The application must never invoke Windows toast notifications, system tray notification bubbles, audio alerts, or focus-stealing modals. Visual cues exist solely through character animation states and an on-demand hover pill.
* **Tight Window Bounds:** The Tauri native window must be sized strictly to the bounding box of the pet and its hover element (approximately `160x180 px`). Fullscreen transparent overlays (`WS_EX_TRANSPARENT`) are explicitly prohibited, as they intercept click events and disrupt system utilities such as the Windows Snipping Tool.
* **Zero Taskbar & Alt+Tab Footprint:** Initialize windows with `skipTaskbar: true`. The application must not appear in the Windows Taskbar or the Alt+Tab application switcher. Control access is restricted to the Windows System Tray and direct interaction with the pet widget.
* **Minimal Resource Consumption:** Idle memory consumption must remain strictly below `40 MB RAM`, maintaining baseline CPU utilization under `0.5%`. Polling loops and animation frames must throttle or suspend when the display turns off or locks.
* **No Scraping:** Contribution telemetry must be acquired exclusively through the authenticated GitHub GraphQL API.

---

## 3. Recommended Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Desktop Shell & OS Integration** | Tauri v2 (Rust) | Frameless transparent window management, system tray menus, autostart lifecycle hooks, secure background polling |
| **UI & Animations** | React + TypeScript + Vite | Component lifecycle, deterministic state rendering, lightweight hover pill overlay, settings management |
| **Styling** | Tailwind CSS | Layout composition, keyframe definitions, CSS `steps()` frame-by-frame sprite playback, glassmorphic styles |
| **API Integration** | GitHub GraphQL API (`reqwest`) | Fetching nested `contributionsCollection` datasets for local date evaluation and continuous streak tallying |
| **Local Persistence** | `tauri-plugin-store` (JSON) | Secure local storage for personal access tokens, window coordinate caching, and preference state |

---

## 4. Functional Requirements

### 4.1 Window & OS Behavior

* **Always-On-Top & Transparent:** Initialize the native window with `transparent: true`, `decorations: false`, `alwaysOnTop: true`, `resizable: false`, and `skipTaskbar: true`.
* **Draggable & Position Memory:** Clicking and dragging the character body repositions the native window via `data-tauri-drag-region`. Upon drag conclusion, persist the final `(x, y)` coordinate vector to local storage and clamp it to active display bounds on relaunch.
* **Auto-Start on Boot:** Utilize `tauri-plugin-autostart` by default to register the application with Windows launch registry keys, toggleable via Settings.
* **System Tray Menu:** Provide a dedicated system tray context menu with:
  * `Refresh Streak Now`
  * `Toggle Ghost Mode` (Enables `setIgnoreCursorEvents(true)` combined with 30% window opacity)
  * `Settings...` (Opens an independent, standard framed configuration window)
  * `Quit`
* **Global Shortcut for Ghost Mode:** Provide an optional global shortcut binding (`Ctrl+Shift+G`) to quickly toggle cursor pass-through during high-precision tasks or media consumption.

### 4.2 GitHub Streak Engine (Rust Backend)

* **Authentication:** Support standard user profile ingestion via GitHub username accompanied by a fine-grained Personal Access Token (PAT) configured with public read-only scopes.
* **GraphQL Query:** Execute structured queries against the GitHub v4 GraphQL endpoint targeting calendar contribution records:

```graphql
query($username: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $username) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
```

* **Local Timezone Awareness:** Compute date thresholds and remaining hours until midnight using the local operating system timezone rather than UTC boundaries.
* **Streak Calculation Rules:**
  * `commitsToday`: Direct summation of contributions associated with the current local calendar date.
  * `currentStreak`: Total contiguous days containing `contributionCount >= 1`. If `commitsToday == 0`, the streak counter reflects continuous days concluding yesterday, ensuring the active count is visibly displayed as pending.
* **Polling & Resilience:** Background polling tasks must execute at an interval of 15 minutes. Broadcast updates to the frontend via a custom `streak-updated` event. Network or authentication failures must yield graceful fallback states (`OFFLINE` / `UNCONFIGURED`) without throwing uncaught native errors.

### 4.3 Character State Machine

The interface rendering pipeline processes a deterministic finite state machine calculated using the tuple `(commitsToday, localHour, justCommitted)`:

| State | Trigger Condition | Visual / Animation Behavior |
| :--- | :--- | :--- |
| `UNCONFIGURED` | Credentials missing in local store | Inquisitive idle pose with a minimal floating indicator prompting initial configuration |
| `IDLE` | `commitsToday == 0` AND `06:00 <= hour < 17:00` | Relaxed seated pose, ambient blinking, subtle intermittent movement |
| `REMINDING` | `commitsToday == 0` AND `17:00 <= hour < 21:00` | Alert posture, foot-tapping cadence, expressive glance toward the screen |
| `URGENT` | `commitsToday == 0` AND (`hour >= 21:00` OR `hour < 06:00`) | Animated stress indicators, nervous pacing, urgent expression |
| `CELEBRATING` | Edge transition: `commitsToday == 0` to `>= 1` | 5-second dynamic success animation with celebratory particles, then transitions to `SLEEPING` |
| `SLEEPING` | `commitsToday >= 1` (post-celebration) | Resting pose accompanied by subtle floating sleep indicators until local midnight |

Assets should be integrated as modular SVGs or indexed sprite-sheets loaded via CSS `steps()` inside `src/assets/sprites/` to facilitate downstream character customization.

### 4.4 Hover Pill (Zero-Clutter Status)

* Remains hidden during baseline idle conditions to minimize visual noise.
* Cursor entry onto the window container initiates a smooth CSS opacity transition revealing a compact status pill directly above the character:
  * **Uncommitted Example:** `🔥 14d • 0/1 today • 4h left`
  * **Committed Example:** `🔥 15d • 3 today • Safe!`

### 4.5 Phase 2 Roadmap (Out of Scope for v1)

* **Streak Evolution Cosmetics:** Programmatic unlocking of visual accessories tied to sustained milestones (e.g., 7-day badge, 30-day accessory, 100-day visual aura), resetting if streak continuity drops.
* **Local Git Hook Integration:** Embedded local HTTP/IPC listener to intercept local Git `post-push` hooks, triggering the `CELEBRATING` state instantly without waiting for the remote API poll cycle.

---

## 5. Data Contracts & Schemas

### 5.1 Local Configuration (`config.json`)

```json
{
  "githubUsername": "octocat",
  "githubToken": "github_pat_11AAAAAA0123456789",
  "pollIntervalMinutes": 15,
  "autoStart": true,
  "ghostMode": false,
  "windowPosition": {
    "x": 1680,
    "y": 860
  }
}
```

### 5.2 Backend-to-Frontend Payload (`StreakStatus`)

```json
{
  "commitsToday": 0,
  "currentStreak": 14,
  "hoursLeftToday": 4,
  "lastUpdatedIso": "2026-12-29T19:45:00+05:30",
  "status": "ok"
}
```

---

## 6. Proposed Directory Structure

```text
github-streak-pet/
├── PRD.md
├── AGENTS.md
├── src/
│   ├── main.tsx
│   ├── App.tsx                 # Pet overlay window
│   ├── SettingsApp.tsx         # Separate settings window
│   ├── components/
│   │   ├── PetSprite.tsx       # State-driven animated character
│   │   └── HoverPill.tsx       # Compact status pill on hover
│   ├── hooks/
│   │   └── useStreakState.ts   # Listens to Tauri events & computes state machine
│   ├── assets/
│   │   └── sprites/            # SVG or pixel sprite sheets per state
│   └── styles/
│       └── pet.css
├── src-tauri/
│   ├── tauri.conf.json         # Transparent, frameless, alwaysOnTop, skipTaskbar
│   ├── Cargo.toml
│   └── src/
│       ├── main.rs
│       ├── lib.rs              # App setup, tray menu, autostart, IPC commands
│       ├── github.rs           # GraphQL client + streak calculation logic
│       └── state.rs            # Shared config & polling loop
└── package.json
```

---

## 7. Implementation Milestones & Verification Checks

### Milestone 1: Transparent Desktop Shell

* \[ \] Scaffold Tauri v2 workspace integrating React, TypeScript, and Vite.
* \[ \] Configure native window parameters: `transparent: true`, `decorations: false`, `alwaysOnTop: true`, `skipTaskbar: true`, dimensions `160x180 px`.
* \[ \] Implement window translation using `data-tauri-drag-region`, coordinate caching via `tauri-plugin-store`, System Tray integration, and autostart registration.
* **Verification:** Run `cargo check` and `npm run build`. Verify window transparency, complete absence from the Windows Taskbar, smooth dragging, and position persistence across relaunch cycles.

### Milestone 2: GitHub GraphQL Streak Engine

* \[ \] Implement `src-tauri/src/github.rs` to query `contributionsCollection` and parse streak metrics using local machine time.
* \[ \] Build the dedicated secondary settings window (`SettingsApp.tsx`) to capture and validate user credentials.
* **Verification:** Write unit test suites using `cargo test` covering:
  * Active continuous streak with `0` contributions today.
  * Active continuous streak with `1+` contributions today.
  * Broken streak conditions (zero contributions yesterday and today).
  * Midnight timezone transitions and rollover edge cases.

### Milestone 3: Animated Character State Machine & Polish

* \[ \] Implement `PetSprite.tsx` and `HoverPill.tsx` incorporating the full six-state lifecycle matrix.
* \[ \] Provide a local developer override toggle to simulate all visual states without modifying external system clocks.
* \[ \] Implement tray-driven and shortcut-driven Ghost Mode toggling cursor events and window alpha.
* **Verification:** Run complete release builds (`npm run build` and `cargo test`) and confirm zero native OS notifications are invoked during execution.

---

## 8. Ready-to-Use Prompts for Antigravity IDE

### Step 1: Milestone 1 (`/plan`)

```text
/plan Read @PRD.md and @AGENTS.md. Create a step-by-step implementation plan for Milestone 1 ONLY (Transparent Tauri v2 shell, dragging, position persistence, tray menu, and autostart) targeting Windows. Respect all negative constraints in Section 2. Do not write code until I approve the plan.
```

### Step 2: Milestones 2 & 3 in Parallel (`/swarm`)

```text
/swarm Using @PRD.md and @AGENTS.md, complete Milestone 2 and Milestone 3 in parallel without overlapping files:
- Worker 1 (@github-engine): Implement `src-tauri/src/github.rs` and `state.rs` for the GitHub GraphQL streak query, local timezone math, 15-minute polling, and unit tests.
- Worker 2 (@pet-ui): Implement `src/components/PetSprite.tsx`, `HoverPill.tsx`, `useStreakState.ts`, and `SettingsApp.tsx` for all 6 character states and a dev-only state switcher.
- Verifier: Review diffs against the negative constraints in @AGENTS.md (zero OS notifications, tight window bounds), and verify both `cargo test` and `npm run build` pass.
```