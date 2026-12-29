# AGENTS.md — GitHub Streak Desktop Pet

## Project Context

* **Platform:** Windows 10 / 11 Desktop
* **Stack:** Tauri v2 (Rust backend + React, TypeScript, Vite, Tailwind CSS frontend)
* **Reference Spec:** Always consult `PRD.md` for data contracts, state machine rules, and milestone scope.

---

## Hard Constraints (NEVER Violate)

1. **Zero OS Notifications:** Never install, import, or invoke Windows toast notifications, `tauri-plugin-notification`, system tray balloon tips, audio alerts, or focus-stealing modals. All reminders are strictly visual via character animations and the on-demand hover pill.
2. **Tight Window Bounds:** Keep the pet overlay window strictly bounded to `160x180 px` (`resizable: false`, `decorations: false`, `transparent: true`, `alwaysOnTop: true`). Never create a fullscreen transparent overlay (`WS_EX_TRANSPARENT`).
3. **Zero Taskbar Footprint:** Always configure the pet overlay window with `skipTaskbar: true`. App controls live exclusively in the Windows System Tray and the separate framed Settings window.
4. **No Web Scraping:** Fetch contribution data exclusively via the authenticated GitHub GraphQL API (`contributionsCollection`).
5. **Secret Hygiene:** Never hardcode, log, or commit GitHub Personal Access Tokens (PATs). Store credentials only in local user config via `tauri-plugin-store`.

---

## Architecture & Coding Conventions

* **Tauri v2 Only:** Use Tauri v2 APIs, plugins (`tauri-plugin-autostart`, `tauri-plugin-store`), and capabilities/permissions syntax. Do not use deprecated Tauri v1 APIs.
* **Local Timezone Math:** All streak calculations, "commits today" checks, and "hours left today" values must use the host machine's local timezone, not UTC.
* **Resilient Polling:** Network failures, rate limits, or missing tokens must degrade gracefully to `OFFLINE` or `UNCONFIGURED` states without panicking or crashing the Rust backend.
* **Modular Visual Assets:** Place character SVGs or CSS `steps()` sprite sheets under `src/assets/sprites/` so characters can be swapped without modifying state machine logic.
* **Low Resource Usage:** Keep idle memory under `40 MB` and CPU under `0.5%`. Avoid busy loops or high-frequency timers.

---

## Verification & Workflow Rules

* **Before Marking Any Milestone Complete:**
  * Run `cargo check` and `cargo test` inside `src-tauri/`.
  * Run `npm run build` in the project root to verify TypeScript and Vite bundling.
* **Swarm / Parallel Work:** Respect assigned file boundaries (Rust backend in `src-tauri/src/` vs. React UI in `src/`) and avoid modifying shared config files (`tauri.conf.json`, `Cargo.toml`, `package.json`) without coordinating.
* **Incremental Delivery:** Only implement the milestone requested by the user. Do not jump ahead to Phase 2 features unless explicitly asked.