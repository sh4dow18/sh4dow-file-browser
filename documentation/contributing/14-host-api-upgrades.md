# Host API Upgrades
> How to upgrade the OpenCode/OpenTUI plugin APIs this project depends on. Replaces database migrations: there are no schema migrations, only host SDK upgrades.
***
## Current host contract
| Package | Range in `package.json` | Role |
| ------- | ----------------------- | ---- |
| `@opencode/plugin` | `^2.6.7` (installed `2.6.7`) | OpenCode V2 plugin authoring API |
| `@opentui/core` | `^0.9.19` (installed `0.9.19`) | Native renderer primitives, `SyntaxStyle` |
| `@opentui/solid` | `^0.9.19` (installed `0.9.19`) | SolidJS JSX runtime |
| `solid-js` | `^1.9.0` (installed `1.9.21`) | Reactive state |
All four are `peerDependencies` (host-provided) and repeated in `devDependencies` for local typecheck and tests. Keep both lists aligned.
***
## V1 → V2 plugin SDK
This plugin uses the **V2** SDK context:
```ts
import { Plugin } from "@opencode/plugin/tui"
import type { KeymapCommand, PanelInput } from "@opencode/plugin/tui/context"

export default Plugin.define({
  id: "sh4dow-file-browser",
  setup(context) { /* ... */ },
})
```
- V1 module-style plugin hooks are **not** used; do not mix them back in.
- `setup(context)` returns a cleanup function that must release everything: timers (`clearRetry`), data event unsubscribers (`offViewed`, `offCreated`) and the slot unregister (`offSlot`).
- Context areas used by this plugin: `context.ui` (slot, panel, router, toast, dialog), `context.keymap`, `context.data`, `context.storage`, `context.theme`, `context.renderer`.
- Storage semantics differ per method: `storage.memory` is synchronous and ephemeral; `storage.store` returns a `Promise` and is durable.
***
## Upgrade procedure
1. Check the release notes and `node_modules/@opencode/plugin/dist/tui/context.d.ts` (and `@opentui/*` types) for renamed or removed fields.
2. Update the version range in **both** `peerDependencies` and `devDependencies`.
3. `npm install` and commit `package-lock.json`.
4. `npm run typecheck` — the compiler surfaces removed context fields, renamed theme tokens and changed event payload types.
5. `npm test` and `npm run lint`.
6. Save `tui.tsx` in the running TUI and check `C:\Users\ramgi\.local\share\opencode\log\opencode.log` for `stage=setup` errors or reconciler errors.
7. Manual TUI pass (same as a release QA): auto-open, `<leader>s`, panel keys, preview, edit/save, language toggle, help overlay.
8. Update `.opencode/skills/opencode-bridge/SKILL.md` (and `plugin-architecture`/`tui-theming` if token names changed) in the same PR.
***
## API change hotspots
| Area | What breaks | Where |
| ---- | ----------- | ----- |
| Context fields | Renamed/removed `context.ui`, `keymap`, `data`, `storage`, `theme`, `renderer` | `tui.tsx` `setup`, `src/ui/panel.tsx` |
| Render primitives | Only `box`, `text`, `scrollbox`, `image`, `code`, `textarea` are valid; an unknown component throws at runtime and closes the panel | JSX in `src/ui/`, `tui.tsx` |
| Keymap | `context.keymap.layer(factory)` layer shape: `priority`, `enabled`, `commands`, `mode: "global"` | panel + global layers in `tui.tsx` |
| Events | `session.viewed`, `session.created` payload carries `data.sessionID` | `requestOpen` subscriptions |
| Router / panel | `context.ui.router.current()` route shape (`type === "session"`, `sessionID`); `context.ui.panel.open(name)` return value | auto-open and `<leader>s` |
| Storage | `memory` sync vs `store` async signatures | `layout`, `language` accessors |
| Theme tokens | Renamed `background.*`, `text.*`, `syntax.*`, `markdown.link`, `feedback.*` | `src/ui/syntax.ts`, `src/ui/theme.ts`, `src/constants/filetypes.ts`, `src/lib/filetypes.ts` |
| OpenTUI | `SyntaxStyle`, `TextAttributes`, `NativeResourceOwner`, `ScrollBoxRenderable`, `TextareaRenderable` | `src/ui/syntax.ts`, `src/ui/`, `tui.tsx` |
| Error API | `ui.toast.show({ message, variant })`, `ui.dialog.alert` | error paths in `tui.tsx` and `src/ui/panel.tsx` |
***
## Checking the OpenCode skill
- The in-repo bridge reference is `.opencode/skills/opencode-bridge/SKILL.md`. Read it before changing host wiring and update it when the API changes.
- Related skills: `.opencode/skills/plugin-architecture/SKILL.md` (layer boundaries, cleanup), `.opencode/skills/tui-theming/SKILL.md` (token list), `.opencode/skills/error-handling/SKILL.md` (`handleAsync`/`logError`).
- Type truth for the installed version lives in `node_modules/@opencode/plugin/dist/tui/context.d.ts` and `node_modules/@opencode/plugin/README.md`.
***
## Common errors
| Error | Solution |
| ----- | -------- |
| `npm run typecheck` fails right after a bump | Read the changed `.d.ts` in `node_modules`, update call sites; do not cast to `any` to silence it |
| Panel closes after saving `tui.tsx` | Unknown JSX component or render error; check the log, replace with a real primitive |
| Duplicate keymap actions / listeners after hot reload | Cleanup is incomplete; unsubscribe events and release layers/timers in the returned cleanup |
| Language save no longer awaits | `storage.store` signature changed; keep `handleAsync` wrapping the Promise |
| Wrong theme colors | Token renamed; map to the nearest semantic token in `tui-theming`, never a literal |
