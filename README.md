# sh4dow-file-browser

File browser panel plugin for the OpenCode TUI: a collapsible project tree with file preview, inline editing, system-app opening and rendered markdown, mounted on the `session.panel` slot.

## Features

- Project tree rooted at the current session directory, with gitignore-aware filtering.
- Preview for text, images (`png`, `jpg`, `jpeg`, `gif`, `webp`), video and external files, cached by file mtime.
- Inline editing for text files up to 2 MB (`Ctrl + S` to save).
- Rendered markdown preview toggled with `m`.
- Bilingual UI (English by default, Spanish with `t`), persisted across restarts.
- `?` shows every binding in a help dialog.

## Install

Copy this folder to `~/.config/opencode/plugins/sh4dow-file-browser/`. OpenCode loads `tui.tsx` and provides the runtime dependencies (`@opencode/plugin`, `@opentui/*`).

Open the panel with `<leader>s` or the "Sh4dow File Browser: open" command.

## Development

Requirements: Node 24+.

```sh
npm install
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run lint        # biome check .
npm run format      # biome check --write .
```

The plugin hot-reloads inside the TUI when a file is saved. Check `~/.local/share/opencode/log/opencode.log` for `sh4dow-file-browser` errors.

## Structure

- `tui.tsx`: plugin entry, panel component and keymap commands.
- `lib.ts`: pure helpers (tree flattening, clipping, file head reading, gitignore parsing).
- `logging.ts`: log file path, `Result` type, `logError` and `handleAsync`.
- `filetypes.ts`: extension table, icons and derived extension sets.
- `syntax.ts`: syntax style, scroll props and panel background.
- `strings.ts`: English and Spanish message catalogs.
- `test/`: vitest unit tests for `lib.ts`.

## Conventions

- UI text localized through `strings.ts`; code, branches, commits, PRs and issues in English.
- Colors and icons come from `context.theme`.

## License

Private project.
