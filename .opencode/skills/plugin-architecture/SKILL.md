---
name: plugin-architecture
description: Use when creating or modifying code in sh4dow-file-browser to keep layer separation across render components, state, fs services, keymap, and theme with one-way imports, barrels, and co-location.
license: MIT
compatibility: opencode
---

# Plugin Architecture — layer separation only

This skill covers ONLY layer separation and import direction for `tui.tsx` and optional helper modules under the plugin folder. It does NOT cover formatting, theming, or error copy.

## Layers

- Render components (`SessionSidebar`, `Row`, `TypeIcon`, preview blocks, confirm dialogs): JSX only with real primitives (`box`, `text`, `scrollbox`, `image`, `code`, `textarea`); receive data by props; no fs, no keymap registration, no business logic.
- State/view model (signals, module-level controller, `expanded`, `dirs`, `index`, `editing`, derived memos): state and derived values; no IO, no JSX.
- Services/IO (`walk`, `preview`, save, `openExternally`): `node:fs`, `node:path`, `node:child_process`; pure functions over inputs; no JSX, no theme lookups, no `context.keymap`.
- Keymap layer: `context.keymap.layer(factory)` commands — panel layer (priority 120, enabled while `panel.focused`) and global layer (`mode: "global"`, `<leader>s`, enabled when the panel is not current). Commands only delegate to controller/state functions.
- Presentation helpers (`iconFor`, `createSyntaxStyle`, widths): pure formatting from theme values; no IO.
- Theme: `context.theme` values flow in as arguments/props; no duplicated token constants.

## Direction

`setup(context)` wiring (slot/panel, data events, keymap) -> state/controller -> services. Lower layers never depend on higher layers: services never import UI or keymap; render components never import fs, path, or child_process; keymap commands never call fs directly. Inside one file, enforce this by function placement and parameter passing.

## Barrels and co-location

- Split files under the plugin folder (`services/fs.ts`, `state/controller.ts`, `ui/rows.tsx`) only when it meaningfully reduces coupling; otherwise keep `tui.tsx` single-file.
- Co-locate private helpers beside their owner. Each module folder exposes an `index.ts` barrel that re-exports only its public surface; no deep imports into private files.

## Naming

- Components `PascalCase` = function name (`TypeIcon`); controller/state functions `camelCase` (`toggleDir`, `moveSelection`); services as verbs (`readEntry`, `saveFile`, `openExternally`). Route constant `ROUTE = "sh4dow-file-browser"`.

## Violations to fix

- `fs.readFileSync` inside a JSX component -> move to a service, call from state/controller.
- Keymap command running `writeFileSync` or `spawn` inline -> delegate to controller/service.
- Theme lookup inside a service -> pass the resolved style value from the caller.
- New row component copied into another view -> reuse the shared row primitive.
- New `context.data.on` subscription in `setup` without cleanup -> see `opencode-bridge`.

## Verification

- `grep` for inverted imports: services have no `solid-js`/UI imports; render has no `node:fs`/`node:path`/`node:child_process`/keymap; keymap commands have no fs calls.
- Only real OpenTUI components (`box`, `text`, `scrollbox`, `image`, `code`, `textarea`) appear in JSX; an unknown component throws at runtime and closes the panel.
- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: setup clean, no reconciler errors; manual TUI test of the affected flow.

## Out of scope

- Formatting: see `ts-format`.
- Theming tokens: see `tui-theming`.
- API bridge, events, and cleanup: see `opencode-bridge`.
- Error copy and logging: see `error-handling`.
