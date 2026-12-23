# State and Storage
> What the plugin keeps in memory, what survives restarts, and how to reset it. Replaces database backup: there is no database and no export job.
***
## In-memory state (per mounted panel)
Held in SolidJS signals/plain variables inside `SessionSidebar` (`src/ui/panel.tsx`). Lost when the panel unmounts or the TUI exits; the module-level controller and language signals live in `src/state/module.ts`.
| State | Meaning | Reset behavior |
| ----- | ------- | -------------- |
| `expanded`, `dirs` | Tree expansion and cached directory listings | Rebuilt from disk for the current root |
| `gitignored` | Parsed `.gitignore` names for the root | Reread when the directory reloads |
| `index` | Selected row index | Clamped at read time (`clampIndex`) |
| `editing` | Open editor buffer `{ path, text }` | Cancel edit or save clears it |
| `markdownPreview` | Raw-source toggle for markdown rows | Reset when selection moves to another path |
| `previewCache` | Bounded preview cache keyed by path, validated by mtime | Dropped on unmount; reloaded when mtime changes |
| `status` | Transient banner (error/success) | Cleared on next action/success |
***
## Host storage
| Key | API | Shape | Lifetime |
| --- | --- | ---- | -------- |
| `layout` | `context.storage.memory("layout", { initial: { open: false } })` | `{ open: boolean }` | Ephemeral: survives hot reload, gone when the TUI exits |
| `language` | `context.storage.store("language", { initial: { locale: "en" } })` | `{ locale: "en" \| "es" }` | Durable: persisted to disk by the host, survives restarts, live-synced across running TUI instances |
- **What persists**: only `language.locale`. Nothing about the tree, selection, editor buffer, preview cache or error banner persists.
- No parallel copy of either store is kept; reads/writes go through the returned accessor.
- `layout` update is synchronous; `language` update returns a `Promise` and its failure becomes a banner error through `handleAsync` and `logError` ("Language.toggle").
***
## Backup
There is nothing to back up beyond the single `language` value:
- the host persists durable plugin state as JSON under the OpenCode data directory (`~/.local/share/opencode/` on this machine, `storage/plugin/` subtree); the exact per-plugin file layout is owned by OpenCode, not by this repo;
- the only value stored by this plugin is `{ "locale": "en" | "es" }` under key `language`;
- all other data is either in memory or re-read from the project directory on disk (the real source of truth for files).
***
## How to reset
| Goal | Steps |
| ---- | ----- |
| Reset language to English | Focus the panel and press `t` until the header shows English (writes `{ locale: "en" }`) |
| Reset the tree open flag | Toggle project open/close (`f` hint); `layout` needs no reset because it dies with the TUI session |
| Reset all persisted plugin state | Quit OpenCode and clear the plugin's durable storage entry from the host data directory (owned by OpenCode), or toggle language back to `en` before quitting |
| Reload code and state after an error | Save the file (hot reload) and reopen the panel with `<leader>s` |
***
## Verification
- Toggle `t`, restart the TUI, open the panel: locale is preserved.
- Open/close the project tree, restart the TUI, open the panel: tree starts collapsed (`layout.open === false`).
- Restart the TUI after toggling language: persisted value survives, no storage errors in `C:\Users\ramgi\.local\share\opencode\log\opencode.log`.
