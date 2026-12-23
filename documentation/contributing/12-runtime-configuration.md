# Runtime Configuration
> What configures the plugin at runtime: host-provided dependencies, load path, storage keys and theme tokens. No connection strings, no `.env`, no config file.
***
## Plugin load path
| Item | Value |
| ---- | ----- |
| Installed folder | `~/.config/opencode/plugins/sh4dow-file-browser/` |
| Entry file | `tui.tsx` (`package.json` `"main": "tui.tsx"`) |
| Build step | None; OpenCode compiles the TSX and hot-reloads on save |
| Route / panel name | `sh4dow-file-browser` (`ROUTE` in `src/constants/panel.ts`) |
| Open shortcut | `<leader>s`, palette command "Sh4dow File Browser: open" |
`opencode.json` in the repo only declares `$schema`; the plugin reads no settings from it.
***
## Host-provided dependencies
Declared as `peerDependencies` (and repeated in `devDependencies` for local typecheck/tests). The OpenCode host supplies them at runtime; nothing is bundled.
| Package | Range | Used for |
| ------- | ----- | -------- |
| `@opencode/plugin` | `^2.6.7` | `Plugin.define`, `KeymapCommand`, `PanelInput`, TUI context types |
| `@opentui/core` | `^0.9.19` | `SyntaxStyle`, `TextAttributes`, renderable types |
| `@opentui/solid` | `^0.9.19` | JSX runtime and `JSX` types |
| `solid-js` | `^1.9.0` | Signals, memos, effects, `For`/`Index`/`Show` |
Host context used: `context.ui` (slot, panel, router, toast, dialog), `context.keymap`, `context.data`, `context.storage`, `context.theme`, `context.renderer`.
***
## Storage keys
| Key | API | Shape | Initial | Persists |
| --- | --- | ----- | ------- | -------- |
| `layout` | `context.storage.memory` | `{ open: boolean }` | `{ open: false }` | No; closes on TUI exit, survives hot reload |
| `language` | `context.storage.store` | `{ locale: "en" \| "es" }` | `{ locale: "en" }` | Yes; durable JSON via host storage |
- `layout.open` is toggled by the project open/close action (`f` hint in the header).
- `language.locale` is toggled with `t`; the panel starts in English until storage is read. See [State and Storage](13-state-and-storage.md) for reset steps.
***
## Theme tokens
Colors and icons come from `context.theme`; nothing is hardcoded.
| Area | Tokens |
| ---- | ------ |
| Surfaces | `background.base`, `background.raised.base`, `background.raised.max` |
| Text | `text.base`, `text.muted`, `text.action.primary.selected` |
| Syntax and markdown | `syntax.*` (via `createSyntaxStyle` in `src/ui/syntax.ts`), `markdown.link` |
| Feedback | `feedback.success`, `feedback.error` |
| Icons | `iconFor` in `src/lib/filetypes.ts` maps file kinds from the extension table in `src/constants/filetypes.ts` to the tokens above |
Single allowed literal: `PANE_BG = "black"` in `src/ui/theme.ts`, used as the opaque panel/scrollbox background when the host theme background is `transparent`.
***
## Commands and layers
| Layer | Scope | Details |
| ----- | ----- | ------- |
| Panel layer | priority `120` | Enabled while `panel.focused`; tree, preview, edit, save, toggle keys |
| Global layer | `mode: "global"` | `<leader>s` when no panel is open; opens `ROUTE` |
The panel keymap controller is published by the mounted `SessionSidebar` (`src/ui/panel.tsx`) via the module-level `createSignal` in `src/state/module.ts`.
***
## Verification
- `grep` for color literals in `tui.tsx` and `src/`: only the documented black fallback (`PANE_BG` in `src/ui/theme.ts`) is allowed.
- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: `stage=setup` clean after save/reload.
- Manual TUI test in the active theme (including a transparent background theme).
