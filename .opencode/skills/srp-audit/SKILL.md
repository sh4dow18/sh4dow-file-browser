---
name: srp-audit
description: Use when reviewing a file in sh4dow-file-browser to verify Single Responsibility Principle and relocate misplaced functions to their correct layer.
license: MIT
compatibility: opencode
---

# SRP Audit - one file, one responsibility

Scope: audit ONE file (the current one or the path given) and relocate functions to their real owner. Does not change behavior, rename public APIs, or review style.

## Layers in this project

- Render components (`Row`, preview blocks, `TypeIcon`): JSX only; receive data by props.
- View state (signals, controller, expanded/cache/selection): state and derived values; no IO.
- Keymap layer: commands that delegate to controller functions; no fs calls or business logic inline.
- IO services (`walk`, `preview`, save, `openExternally`): `node:fs`, `node:path`, `node:child_process`; no JSX.
- Presentation helpers (`iconFor`, syntax rules, widths): pure formatting from theme values.

## Steps

1. Inventory every function and handler in the file with signature + one line: domain, data source, whether the caller needs the owning UI.
2. Classify each as `native`, `misplaced` or `mixed`:
   - `misplaced`: works on a foreign domain without needing the UI. E.g. `readFileSync` inside JSX, a keymap command doing file IO, theme lookups inside IO.
   - `mixed`: does both -> split; UI stays, data logic moves to a helper.
3. Move, never copy: update every reference, delete the old definition.
4. Split the file into modules under the plugin folder (e.g. `services/fs.ts`, `ui/rows.tsx`) only when it meaningfully reduces coupling; otherwise keep `tui.tsx` single-file.
5. Verify: `grep` the old name (0 broken references), TUI log without setup/reconciler errors, manual test of the affected flow.

## Don't

- Don't audit more than one file per run unless asked.
- Don't reformat or rename unrelated code.
- Don't define theming here. See `tui-theming`.
