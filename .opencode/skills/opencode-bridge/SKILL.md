---
name: opencode-bridge
description: Use when wiring OpenCode plugin APIs in sh4dow-file-browser (ui, keymap, data, storage) with short commands versus long work, progress events, typed errors, and listener cleanup.
license: MIT
compatibility: opencode
---

# OpenCode Bridge — plugin API calls, commands, and listeners

This skill covers ONLY the bridge between `tui.tsx` and the OpenCode host: `Plugin.define({ id, setup(context) })` with `context.ui`, `context.keymap`, `context.data`, and `context.storage`. It does NOT cover the fs pipeline or styling.

## Order

1. Short operation vs long work: quick actions (open/close panel, toggle a dir, read a file, save, open externally) run directly from the command handler. Heavy work (recursive walk of a large tree, large preview, batched IO) starts async, returns immediately so keys stay responsive, and reports progress/result through the controller into the status line. Never block a keymap handler with a long operation.
2. Keymap: `context.keymap.layer(factory)` returns `{ priority, enabled, commands }`; each command declares `bind`, `run`, `enabled` (plus `mode: "global"` on the global layer). Panel layer: priority 120, enabled while `panel.focused`. Global layer: `<leader>s` opening the panel with `mode: "global"` and `enabled` only when the panel is not current. Commands only delegate to controller/services.
3. UI: `context.ui.slot({ append: "session.panel", render })` mounts the panel; `context.ui.panel.open(name, { presentation })` opens it; `context.ui.router.current()` inspects the current route before auto-open (checks `type === "session"` and `sessionID`).
4. Data events: `context.data.on("session.viewed" | "session.created", handler)`; the event carries `data.sessionID`. Auto-open retries against the current route; errors from a failed open are logged, not thrown.
5. Storage: `context.storage.memory(key, initial)` for ephemeral panel state and `context.storage.store(key, initial)` for persisted state (`layout`, filters). Read/write through the returned accessor; never keep a parallel copy.
6. Typed errors: model operations return typed results (for example `{ ok: true, value } | { ok: false, code, message }`), and failures flow through `handleAsync`/`logError` (see `error-handling`). Never pass raw host or fs errors straight to the UI.
7. Cleanup: every `context.data.on` call returns an unsubscribe function; call all of them (plus timers and the slot unregister function) in the cleanup returned from `setup` or in `onCleanup`. Hot reload on save must not leave duplicate listeners or duplicate layers.

## Naming

- Event names exact: `session.viewed`, `session.created`; slot `session.panel`; panel route constant `ROUTE = "sh4dow-file-browser"`.
- Storage keys short and stable: `layout`.
- Commands named by action (`toggle`, `open`, `save`, `cancel`) and mapped to controller functions.

## Examples

- OK: subscribe to `session.viewed` and `session.created` with retry against `context.ui.router.current()`, collect both unsubscribers, and release them in the returned cleanup.
- OK: global layer command binds `<leader>s`, opens the panel, and sets `enabled` so it is suggested only when no panel is open.
- WRONG: `setInterval` polling storage/session state; a `data.on` subscription without cleanup; calling `panel.open` without checking the current route.
- WRONG: fs calls or business logic written inline inside a keymap `run`.

## Verification

- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: `stage=setup` clean after save/reload; no reconciler errors from duplicate layers or listeners.
- Manual TUI test: auto-open on `session.viewed`/`session.created`, `<leader>s` global open, panel keys, save while open (reloads without duplicate command execution).
- Render uses only real components (`box`, `text`, `scrollbox`, `image`, `code`, `textarea`); an unknown component throws at runtime and closes the panel.

## Out of scope

- fs services and module boundaries: see `plugin-architecture`.
- Error messages and logging format: see `error-handling`.
- Styles and theme tokens: see `tui-theming`.
