# Frequently Asked Questions
> Common problems and solutions for sh4dow-file-browser. No Android, backend, auth, database or
> keystore sections apply here.
***
## Development and tooling
### `typecheck`, `test` or `lint` fails on a fresh clone
Run `npm install` first (Node 24+). There is no build step: `npm run typecheck` runs `tsc --noEmit`,
`npm test` runs `vitest run` and `npm run lint` runs `biome check .`. To apply formatting and safe
fixes, run `npm run format`.
### Formatting fails `npm run lint`
`biome.json` enforces spaces, 120 columns, double quotes and no semicolons. Run `npm run format`, then
re-check `npm run lint`.
### Can I import a new runtime package?
Only Node built-ins and the host peers (`@opencode/plugin`, `@opentui/core`, `@opentui/solid`,
`solid-js`) are available to the plugin (`tui.tsx` and `src/` modules) at runtime; OpenCode provides
them. See [Packages](17-packages.md).
***
## TUI runtime
### Panel does not open
Use `<leader>s` or the "Sh4dow File Browser: open" command. Auto-open listens to `session.viewed`
and `session.created` with retries, so a newly opened session should attach it too.
### The panel closed or the TUI broke after saving
OpenCode hot-reloads the plugin when a source file is saved. A component missing from the renderer throws at runtime and
closes the panel. Check `C:\Users\ramgi\.local\share\opencode\log\opencode.log` for
`sh4dow-file-browser`, `stage=setup` or `reconciler` entries ([Logs](18-logs.md)), reopen the panel
and continue.
### Log has no plugin records
Confirm the path: `%USERPROFILE%\.local\share\opencode\log\opencode.log`, or under `XDG_DATA_HOME`
if that variable is set. Log write failures are swallowed on purpose, so a missing file is possible
when the path is not writable; the TUI still works.
### UI is in the wrong language
Press `t` to toggle English/Spanish; the choice is persisted in storage. Default is English. Text
lives in `src/strings/`, so missing translations are fixed there, not in components.
### Keys do not respond while the panel is open
The panel keymap layer has priority 120 and is active while `panel.focused`; the `<leader>s` shortcut
lives in the global layer. Click or focus the panel, press `?` to see every binding, and remember
`Ctrl + S` saves edits and `m` toggles rendered markdown.
***
## Preview and editing
### A file opens externally instead of previewing
Preview covers text, images (`png`, `jpg`, `jpeg`, `gif`, `webp`) and video; other file types are
offered to the system app.
### Text file shows a binary note instead of content
Binary-looking content never reaches the code viewer; it is replaced by the localized binary note
(`src/strings/` `preview.binary`), and an edit request on it is ignored.
### A large text file is not editable
Inline editing is capped at 2 MB per text file. Preview is cached by file mtime.
### Markdown shows raw text
Press `m` to toggle the rendered markdown preview.
***
## Git and PRs
### Commit rejected: `commit-msg: expected '#<issue> <type>(<scope>): <description>'`
The husky hook requires `#<issue> <type>(<scope>): <desc>` in lowercase English, with allowed types
`feat|fix|refactor|docs|style|test|chore` and a mandatory scope. `#` must match the branch issue. See
[Commits](06-commits.md).
### The hook is not running
Run `git config --get core.hooksPath`; it should be `.husky/_`. `npm install` triggers the `prepare`
script (`husky`). See [GitHub Configuration](19-github-config.md).
### CI is red
CI runs `npm ci`, `npm run typecheck` and `npm test` on Node 24. Reproduce locally with the same
commands. CI does not run `npm run lint`, so run it yourself before pushing.
***
## Versions and releases
### Where is the version defined?
`version` in `package.json` (currently `1.0.0`) plus `package-lock.json`. There is no Gradle file,
no `versionCode`, no signing config, and no release workflow in this repository.
***
## Where to find help
| Resource | Where |
| -------- | ----- |
| Issues | https://github.com/sh4dow18/sh4dow-file-browser/issues |
| Guide | [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| Board | GitHub Project `Sh4dow File Browser` |
| Agent skills | [AI Usage](20-ai.md) |
| OpenCode docs | https://opencode.ai/docs |
