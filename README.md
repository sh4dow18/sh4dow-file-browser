# sh4dow-file-browser
> **OpenCode TUI plugin** · *File explorer panel with preview, inline editing and external opening*
> Built with **TypeScript + SolidJS + OpenTUI**
<p align="center">
  <a href="#about">About</a> •
  <a href="#features">Features</a> •
  <a href="#tech-stack">Stack</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#documentation">Documentation</a>
</p>

***
## Table of Contents
- [About](#about)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Testing and CI](#testing-and-ci)
- [Documentation](#documentation)
- [How to Contribute](#how-to-contribute)
- [Ownership](#ownership)
***
## About
**sh4dow-file-browser** is a local OpenCode TUI plugin: a collapsible project tree for the current
session directory with syntax-highlighted preview, rendered markdown, inline editing and native
external opening. It mounts on the `session.panel` slot and is loaded by OpenCode from the plugins
folder; there is no build step and no backend.
| Attribute | Detail |
|---|---|
| **Name** | `sh4dow-file-browser` |
| **Version** | `1.0.0` |
| **License** | MIT |
| **Slot** | `session.panel` |
| **Route** | `sh4dow-file-browser` |
| **Entry** | `tui.tsx` (`Plugin.define`) |
| **Runtime deps** | Provided by the OpenCode host: `@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js` |
| **Package** | npm-ready (`package.json`, MIT) · install manually or `npm install sh4dow-file-browser` once published |
***
## Features
| Feature | Description |
|---|---|
| **File tree** | Expand/collapse directories rooted at the session directory; folders first; Nerd Font icons; root `.gitignore` names plus common vendor folders filtered out |
| **Code preview** | Bounded read (500 lines / 400 cols / 256 KB) with syntax highlighting for common languages; truncation state shown |
| **Media and external files** | Image preview, video state, `Open with system app` hint for external files |
| **Markdown** | Toggle between rendered markdown and source with `m` |
| **Inline editing** | Edit text files up to 2 MB with `e`, save with `Ctrl + S`, cancel with `Escape` |
| **Open externally** | Open the selected file with the OS opener (`explorer` / `open` / `xdg-open`) using `o` |
| **Bilingual UI** | English by default, Spanish with `t`; locale persisted across restarts |
| **Preview cache** | Up to 200 previews cached and invalidated by file mtime |
| **Error surfacing** | Failures become status-line banner messages (localized per operation) instead of crashing the TUI |
| **Help dialog** | `?` lists every binding and command |
| **Auto-open** | Opens on `session.viewed` / `session.created`; `<leader>s` opens it on demand |
| **Panel keys** | `j`/`k`/arrows move, `Enter`/`Right`/`l` open, `Left`/`h` collapse/up, `f` show/hide files, `r` refresh, `q` close panel |
***
## Tech Stack
| Layer | Technology | Purpose |
|---|---|---|
| **Language** | TypeScript 5.9 (`strict`, no emit) | Plugin and helper modules |
| **UI** | SolidJS 1.9 · OpenTUI (`@opentui/solid`, `@opentui/core`) | Panel components, scrollboxes, `code`, `textarea`, `image` |
| **Host API** | `@opencode/plugin` | `Plugin.define`, `session.panel` slot, keymap layers, storage, data events |
| **Runtime** | Node 24+ (`node:fs`, `node:path`, `node:child_process`) | File system IO and external opener |
| **Tests** | Vitest 5 (`test/**/*.test.ts`) | Unit tests for pure helpers, git branch service and string catalogs |
| **Lint / format** | Biome 2.6 | Format, lint and import checks |
| **Git hooks** | Husky 9 | `commit-msg` hook validating the commit format |
> Full dependency catalog: [`package.json`](package.json) · see [`documentation/contributing/17-packages.md`](documentation/contributing/17-packages.md).
***
## Architecture
Layered modules under `src/` with one-way dependencies; `tui.tsx` stays a thin entry that wires everything through `Plugin.define`.
```text
entry + state (tui.tsx, src/state/module.ts) ──▶ services (src/services/) ──▶ pure helpers (src/lib/)
          │                                            │
          ▼                                            ▼
ui + theme (src/ui/) · constants (src/constants/)   logging (src/services/logging.ts)
strings (src/strings/) · types (src/types/)
```
| Layer | Modules | Responsibility |
|---|---|---|
| **Entry + state** | `tui.tsx`, `src/state/module.ts` | `tui.tsx`: plugin wiring, slot render, keymap layers (panel priority 120 while focused; global `<leader>s`) and auto-open retries; `module.ts`: controller/language signals, `tr`, `formatCount` and dismissed-session helpers |
| **Types + constants** | `src/types/`, `src/constants/` | Pure type declarations; `ROUTE` and panel limits (`panel.ts`), extension/icon tables (`filetypes.ts`) and extension to highlighter-language map (`languages.ts`) |
| **Services** | `src/services/` | `entries.ts` list entries, `git.ts` `.gitignore`/branch, `preview.ts` load preview, `text.ts` read/save text, `open.ts` external open, `logging.ts` log/errors (`LOG_FILE`, `logError`, `handleAsync`); IO returns `Result` from `src/types/logging.ts` |
| **Pure helpers** | `src/lib/` | `paths.ts`, `text.ts`, `tree.ts`, `gitignore.ts`, `filetypes.ts` (`iconFor`): extension/path helpers, clipping, binary detection, tree flattening, bounded head read, `.gitignore` parsing |
| **Presentation / UI** | `src/ui/` | `panel.tsx` (`SessionSidebar`), `header.tsx`, `tree-list.tsx`, `preview-pane.tsx`, `editor-pane.tsx`, `footer.tsx`, `type-icon.tsx`; `syntax.ts` (`createSyntaxStyle`), `theme.ts` (`PANE_BG`, `scrollProps`) from `context.theme` |
| **Strings** | `src/strings/` | `en.ts`, `es.ts`, `index.ts` (`MESSAGES`); `es` type-checked against the English shape |
**Dependency rule:** entry/state → services → pure helpers; types and constants are leaf modules.
Helpers, UI helpers, constants and strings never touch fs, keymap or the plugin entry. Colors and icons
come from `context.theme`; visible UI text comes from `src/strings/`.
***
## Project Structure
```text
sh4dow-file-browser/
├── tui.tsx                    # Plugin entry: keymap layers, auto-open and session.panel slot render
├── src/
│   ├── types/                 # Pure type declarations (tree, preview, filetypes, strings, logging, ...)
│   ├── constants/             # ROUTE, panel limits, extension/icon tables, highlighter language map
│   ├── lib/                   # Pure helpers: paths, text, tree, gitignore parse, iconFor
│   ├── services/              # IO: entries, git, preview, text read/save, external open, logging
│   ├── strings/               # en.ts, es.ts, index.ts (MESSAGES) UI catalogs
│   ├── state/                 # module.ts: controller/language signals, tr, formatCount, dismissed session
│   └── ui/                    # panel.tsx (SessionSidebar), panes/header/footer/tree, syntax.ts, theme.ts
├── test/
│   ├── files.test.ts          # Unit tests for git branch service
│   ├── lib.test.ts            # Unit tests for pure helpers
│   └── strings.test.ts        # Locale catalog shape tests
├── documentation/contributing/ # 22 team guides
├── .github/workflows/ci.yml   # CI: typecheck + tests on Node 24
├── .husky/commit-msg          # Commit message format hook
├── .opencode/                 # AI skills and commands (skills/*/SKILL.md, commands/)
├── AGENTS.md                  # Rules for AI agents
├── CONTRIBUTING.md            # Root contribution guide
├── README.md
├── package.json               # Scripts, peer/dev deps, npm metadata
├── tsconfig.json              # TypeScript config (strict, JSX via @opentui/solid)
├── vitest.config.ts           # Test include pattern
├── biome.json                 # Formatter/linter config
├── opencode.json              # OpenCode config schema
├── LICENSE                    # MIT
└── package-lock.json
```
***
## Quick Start
### Use the plugin
Prerequisite: a Nerd Font installed and selected in your terminal (the one this project uses is `AnnotationM Nerd Font Mono`; any Nerd Font works). Without one, tree and file icons render as boxes or question marks.
1. **Install:** copy this folder to `~/.config/opencode/plugins/sh4dow-file-browser/` (OpenCode loads
   `tui.tsx` and provides `@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js`), or
   `npm install sh4dow-file-browser` once published.
2. **Restart the TUI.**
3. **Open the panel:** press `<leader>s` or run the "Sh4dow File Browser: open" command. The panel also
   auto-opens when a session is created or viewed. Inside it, `?` shows every binding.
### Development
| Tool | Minimum | Notes |
|---|---|---|
| **Node** | 24 (see CI) | Same version as CI |
| **npm** | Latest | Scripts and lockfile |
| **Git** | Latest | Husky hook |
| **Nerd Font** | Any Nerd Font | Tree and file icons; recommended: `AnnotationM Nerd Font Mono`. Without one the icons render incorrectly |
| **OpenCode** | TUI build with `session.panel` slot | Manual runtime test is required |
```bash
npm install            # also installs the husky commit-msg hook
npm run typecheck      # tsc --noEmit
npm test               # vitest run (30 tests)
npm run lint           # biome check .
npm run format         # biome check --write .
```
The plugin hot-reloads inside the TUI when a file is saved. Restart the TUI if the panel stops
rendering; check `~/.local/share/opencode/log/opencode.log` for `sh4dow-file-browser` errors.
### Troubleshooting
| Symptom | Fix |
|---|---|
| Panel does not open on `<leader>s` | Press the leader key then `s`; or run the "open" command; check the TUI log |
| Panel closes on mount | A missing renderer component throws at runtime; check `opencode.log` (`stage=setup` / reconciler) |
| File missing from tree | Ignored by the root `.gitignore` or a built-in vendor folder; press `r` to refresh |
| "File is too large to edit here" | Inline editing is capped at 2 MB; open it externally with `o` |
| Language not kept | The `language` storage key write failed; the banner shows the error |
| Icons render as boxes or question marks | Install a Nerd Font and select it as the terminal font (recommended: `AnnotationM Nerd Font Mono`) |
More in the [FAQ](documentation/contributing/21-faq.md).
***
## Configuration
| Item | Scope | Purpose |
|---|---|---|
| Storage key `layout` | **Memory (per session)** | `{ open: boolean }` — file-tree visibility, starts closed |
| Storage key `language` | **Persistent** | `{ locale: "en" \| "es" }` — UI language, default `en` |
| `peerDependencies` | **Host** | `@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js` supplied by OpenCode |
| `devDependencies` | **Local** | Same packages plus Biome, Husky, TypeScript, Vitest and Node types for development |
| Theme | **Host** | Colors and icons from `context.theme`; backgrounds from `src/ui/theme.ts` |
No environment file, backend or credentials are needed. Details in
[Runtime Configuration](documentation/contributing/12-runtime-configuration.md) and
[State and Storage](documentation/contributing/13-state-and-storage.md).
***
## Testing and CI
```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run — helpers, git branch + strings catalogs (30 tests)
npm run lint        # biome check .
```
**CI** (`.github/workflows/ci.yml`, on pull requests and pushes to `develop`/`main`): Node 24 → `npm ci`
→ `npm run typecheck` → `npm test`.
**Husky** (`.husky/commit-msg`, installed by `npm install`) rejects commits that do not match
`#<issue> <type>(<scope>): <desc>` (merge, revert and fixup/squash commits are exempt).
**Manual check** before opening a PR: the affected flow works in the real TUI (panel, keys, clicks) and
`~/.local/share/opencode/log/opencode.log` shows no setup or reconciler error for the plugin.
***
## Documentation
Guides in [`documentation/contributing/`](documentation/contributing/) (22 files):
| # | Guide | # | Guide |
|---|---|---|---|
| 1 | [Requirements](documentation/contributing/01-requirements.md) | 12 | [Runtime Configuration](documentation/contributing/12-runtime-configuration.md) |
| 2 | [Getting Started](documentation/contributing/02-getting-started.md) | 13 | [State and Storage](documentation/contributing/13-state-and-storage.md) |
| 3 | [Team](documentation/contributing/03-team.md) | 14 | [Host API Upgrades](documentation/contributing/14-host-api-upgrades.md) |
| 4 | [Workflow](documentation/contributing/04-workflow.md) | 15 | [Distribution](documentation/contributing/15-distribution.md) |
| 5 | [Branching Strategy](documentation/contributing/05-branching.md) | 16 | [Credentials](documentation/contributing/16-credentials.md) |
| 6 | [Commits](documentation/contributing/06-commits.md) | 17 | [Packages](documentation/contributing/17-packages.md) |
| 7 | [Pull Requests](documentation/contributing/07-pull-requests.md) | 18 | [Logs](documentation/contributing/18-logs.md) |
| 8 | [Code Style](documentation/contributing/08-code-style.md) | 19 | [GitHub Configuration](documentation/contributing/19-github-config.md) |
| 9 | [Documentation Guide](documentation/contributing/09-documentation-guide.md) | 20 | [AI Usage](documentation/contributing/20-ai.md) |
| 10 | [Versioning](documentation/contributing/10-versioning.md) | 21 | [FAQ](documentation/contributing/21-faq.md) |
| 11 | [Releases](documentation/contributing/11-releases.md) | 22 | [Learn More](documentation/contributing/22-learn-more.md) |
Root guide: [`CONTRIBUTING.md`](CONTRIBUTING.md) · AI agent rules: [`AGENTS.md`](AGENTS.md)
***
## How to Contribute
```bash
# Branch from develop
git checkout develop && git pull
git checkout -b Feature/123-short-description

# Commit (validated by the husky commit-msg hook)
git commit -m "#123 feat(preview): add image viewer"

# Push and open a PR against develop, titled exactly like the branch
```
- **Branches:** `Feature/*` · `Fix/*` · `Refactor/*` · `Docs/*` as `Type/<issue>-short-description`,
  plus exempt `release/*` and `hotfix/*` — see [Branching Strategy](documentation/contributing/05-branching.md)
- **Commits:** `#<issue> <type>(<scope>): <desc>` in lowercase English, types `feat` | `fix` | `refactor` |
  `docs` | `style` | `test` | `chore`, scope mandatory — see [Commits](documentation/contributing/06-commits.md)
- **PRs:** base `develop`, title = branch name, body in English — see [Pull Requests](documentation/contributing/07-pull-requests.md)
- **Merges:** `develop` 1 approval · `main`/`release/*` 2 approvals · squash merge — `develop` is the
  default branch and `main` receives checkpoints from `develop`
> New to the project? Start with: **Requirements → Getting Started → Workflow**.
***
## Ownership
MIT License © 2026 sh4dow18. Author and maintainer: sh4dow18. Repository:
`github.com/sh4dow18/sh4dow-file-browser`.
<p align="center"><sub>© 2026 sh4dow18</sub></p>
