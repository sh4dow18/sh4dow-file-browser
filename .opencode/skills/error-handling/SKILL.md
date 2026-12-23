---
name: error-handling
description: Use when handling filesystem, child process, storage, or async errors in sh4dow-file-browser with centralized localized messages, typed results, a status line, toast or dialog, and file logging.
license: MIT
compatibility: opencode
---
# Error Handling — error handling only
This skill covers ONLY error reporting and logging in the plugin. It does NOT cover formatting or business logic.
## Order
1. Centralize helpers in a co-located module (`src/services/logging.ts`): `handleAsync<T>(fn, actionName)` returning `Result<T> = { ok: true; value: T } | { ok: false }` and `logError(level, actionName, error)` for manual logging. Create them before scattering try/catch blocks.
2. Wrap every risky call (`fs` read/stat/readdir/write, `child_process` spawn/open, `context.storage`, async work) in `handleAsync` with an explicit `actionName`: `"File.save"`, `"Preview.load"`, `"External.open"`, `"Session.open"`.
3. Display, matching the current API:
   - Inside the panel: the status line (`text` with `feedback.error` for errors, `feedback.success` for confirmations such as `"Guardado"`), one line, localized.
   - Outside the panel or for setup-level actions (`<leader>s`, auto-open): `context.ui.toast.show({ message, variant: "error" })` (`ui.toast` exists in the current API).
   - Blocking or explaining: `context.ui.dialog.alert({ title, message })`; restore panel focus when it closes.
   - Copy comes from the centralized map in `src/strings/` (`en` default, `es` with the language key). Never show a stack trace, raw `err.message`, absolute path, or Node error code to the user.
4. Technical detail goes only to `logError`, which writes to the OpenCode log file. Never log file contents, tokens, or secrets.
5. Error state stays recoverable: the panel keeps the current selection/preview and exposes the retryable action (retry, re-select, or reopen). A failed action must never crash or close the TUI.
## Naming
- `actionName` format `"Area.action"`: `"File.save"`, `"Tree.walk"`, `"External.open"`, `"Layout.toggle"`.
- `logError` levels: `error | warn | info`.
- Visible messages live in the `src/strings/` catalogs (`Messages` type), never inline in JSX handlers.
## Examples
- OK: save fails -> `logError("error", "File.save", err)` + status line `"No se pudo guardar el archivo."` + editing state preserved.
- OK: `<leader>s` cannot open the panel -> toast with `variant: "error"` and the localized message.
- OK: `readdir` fails on a folder -> `logError("warn", "Tree.walk", err)` + row-level `"Carpeta no accesible"`.
- WRONG: `try { ... } catch (e) { console.log(e) }` with an empty status line.
- WRONG: status line shows `EACCES: permission denied, open 'C:\...'`.
## Verification
- `grep` for `console.log` / `console.error`: only allowed inside `logError`.
- Trigger a failure (missing file, folder without permissions, save to read-only path): localized message appears, panel stays open, `C:\Users\ramgi\.local\share\opencode\log\opencode.log` records the technical detail and no unhandled setup/reconciler error.
- Reopen the panel after the failure: state is consistent, no stale error banner.
## Out of scope
- Status-line colors and dialog visuals: see `tui-theming`.
- Plugin API wiring, events, and cleanup: see `opencode-bridge`.
- Validation of list parameters: see `pagination-filtering`.
