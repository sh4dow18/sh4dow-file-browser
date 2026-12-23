# AGENTS.md - sh4dow-file-browser
Local OpenCode TUI plugin: file explorer with preview, editing and external opening, mounted on the `session.panel` slot. Entry: `tui.tsx` at the plugin root; all other modules live under `src/` (`types`, `constants`, `lib`, `services`, `strings`, `state`, `ui`).
## Stack
- TypeScript + SolidJS + OpenTUI (`@opentui/solid`, `@opentui/core`), Node APIs (`node:fs`, `node:path`, `node:child_process`).
- Loaded from `~/.config/opencode/plugins/<name>/tui.tsx`; dependencies are provided by the OpenCode host (`@opencode/plugin/tui`, `@opencode/plugin/tui/context`).
- No build: OpenCode compiles the TSX and hot-reloads on save.
## Validation
- After every change: check the TUI log at `C:\Users\ramgi\.local\share\opencode\log\opencode.log` (`stage=setup` without error, or the reconciler error).
- Test in the real TUI: panel, keys and clicks (render errors only show up at runtime).
## Architecture
- `Plugin.define({ id: "sh4dow-file-browser", setup(context) })`; `ROUTE = "sh4dow-file-browser"`.
- `session.panel` slot; panel keymap layer (priority 120, active while `panel.focused`) and global layer (`<leader>s`).
- Auto-open on `session.viewed` and `session.created` with retries.
- Module-level controller (`createSignal` in `src/state/module.ts`) connects the mounted component with the keymap layer.
- Layered `src/`: `types` -> `constants` -> `lib` -> `services` -> `strings`/`state` -> `ui`; one-way imports, and `tui.tsx` stays a thin entry.
## Conventions
- Visible UI text is English by default (Spanish available with the `t` key, language persisted in storage); code, branches, commits, PRs, issues and docs in English.
- Colors and icons from `context.theme`; nothing hardcoded except backgrounds where the theme is `transparent`.
- The plugin must not break the TUI: any component missing from the renderer throws at runtime and closes the panel.
## Git guardrails
- Branches from `develop`: `Type/<issue>-short-description`, types `Feature|Fix|Refactor|Docs`. Exempt: `main`, `develop`, `release/*`, `hotfix/*`.
- Commit: `#<issue> <type>(<scope>): <desc>` in lowercase English; types `feat|fix|refactor|docs|style|test|chore`; scope mandatory.
- PR: title equal to the branch name, base `develop`, body in English. Merges: `develop` 1 approval; `main`/`release/*` 2, enforced by rulesets (admins bypass). GitHub never allows approving your own PR, admin or not: admins merge their own PRs, other contributors need approval from someone else (an admin if the author is not one).
- `develop` is the default branch; `main` receives checkpoints from `develop`.
