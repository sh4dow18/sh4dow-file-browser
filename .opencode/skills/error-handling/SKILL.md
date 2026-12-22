---
name: error-handling
description: Use when handling filesystem, child process, storage, or async errors in sh4dow-file-browser with centralized Spanish messages, typed results, a status line or dialog, and file logging.
license: MIT
compatibility: opencode
---

# Error Handling — error handling only

This skill covers ONLY error reporting and logging in the plugin. It does NOT cover formatting or business logic.

## Order

1. Centralize helpers in `tui.tsx` (or a co-located module when split): `handleAsync<T>(fn, actionName)` returning a typed result and `logError(level, actionName, error)` for manual logging. Create them before scattering try/catch blocks.
2. Wrap every risky call (`fs` read/stat/readdir/write, `child_process` spawn/open, `context.storage`, async work) in `handleAsync` with an explicit `actionName`: `"File.save"`, `"Preview.load"`, `"External.open"`, `"Session.open"`.
3. Display: the TUI has no toasts. Use the panel status line (`text` with `feedback.error`) or a confirm/dialog state, with a friendly Spanish message from a centralized map (`"No se pudo guardar el archivo. Intenta de nuevo."`). Never show a stack trace, raw `err.message`, absolute path, or Node error code to the user.
4. Technical detail goes only to `logError`, which writes to the OpenCode log file. Never log file contents, tokens, or secrets.
5. Error state stays recoverable: the panel keeps the current selection/preview and exposes the retryable action (retry, re-select, or reopen). A failed action must never crash or close the TUI.

## Naming

- `actionName` format `"Area.action"`: `"File.save"`, `"Tree.walk"`, `"External.open"`.
- `logError` levels: `error | warn | info`.
- Visible messages live in one Spanish message map, never inline in JSX handlers.

## Examples

- OK: save fails -> `logError("error", "File.save", err)` + status line `"No se pudo guardar el archivo."` + editing state preserved.
- OK: `readdir` fails on a folder -> `logError("warn", "Tree.walk", err)` + row-level `"Carpeta no accesible"`.
- WRONG: `try { ... } catch (e) { console.log(e) }` with an empty status line.
- WRONG: status line shows `EACCES: permission denied, open 'C:\...'`.

## Verification

- `grep` for `console.log` / `console.error`: only allowed inside `logError`.
- Trigger a failure (missing file, folder without permissions, save to read-only path): Spanish message appears, panel stays open, `C:\Users\ramgi\.local\share\opencode\log\opencode.log` records the technical detail and no unhandled setup/reconciler error.
- Reopen the panel after the failure: state is consistent, no stale error banner.

## Out of scope

- Status-line colors and dialog visuals: see `tui-theming`.
- Plugin API wiring, events, and cleanup: see `opencode-bridge`.
- Validation of list parameters: see `pagination-filtering`.
