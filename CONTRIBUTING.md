# Contributing to sh4dow-file-browser
> Reference guide for the sh4dow-file-browser team.
***
## What is sh4dow-file-browser
**sh4dow-file-browser** is a local **OpenCode TUI plugin** written in **TypeScript + SolidJS + OpenTUI**,
mounted on the `session.panel` slot:
| Piece | Role |
| ----- | ---- |
| `tui.tsx` | Plugin entry (`Plugin.define`, route `sh4dow-file-browser`): keymap layers, auto-open hooks and `session.panel` slot render |
| `src/ui/panel.tsx` + `src/ui/` | `SessionSidebar` panel component, panes, tree list, header/footer and syntax/theme helpers |
| `src/services/` + `src/lib/` | File system services and pure helpers (tree, gitignore filtering, preview read, save, external open) |
| `src/strings/` | English / Spanish UI catalogs (`en.ts`, `es.ts`, `index.ts`; `en` default, `es` with the `t` key) |
| OpenCode host | Supplies the runtime (`@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js`); the plugin folder is loaded from `~/.config/opencode/plugins/<name>/tui.tsx` |
There is no build step: OpenCode compiles `tui.tsx` and the `src/` modules it imports and hot-reloads on
save. There is no backend, database or keystore; everything runs locally in the TUI process.
***
## Project architecture
```text
entry + state (tui.tsx, src/state/module.ts) ──▶ services (src/services/) ──▶ pure helpers (src/lib/)
          │                                            │
          ▼                                            ▼
ui + theme (src/ui/) · constants (src/constants/)   logging (src/services/logging.ts)
strings (src/strings/) · types (src/types/)
```
| Layer | Module | Responsibility |
| ----- | ------ | -------------- |
| Entry + state | `tui.tsx`, `src/state/module.ts` | `tui.tsx`: `Plugin.define`, `session.panel` slot, keymap layers (panel priority 120 while focused, global `<leader>s`), auto-open on `session.viewed`/`session.created`; `module.ts`: SolidJS signals and module controller |
| Types + constants | `src/types/`, `src/constants/` | Pure type declarations, `ROUTE` and panel limits, extension/icon tables and highlighter language map |
| Services | `src/services/` | `node:fs` / `node:child_process` IO: list entries, read `.gitignore`/branch, load preview, read/save text, open with the system app; logging in `logging.ts` |
| Pure helpers | `src/lib/` | Extension and path helpers, clipping, binary detection, tree flattening, bounded head read, `.gitignore` parsing, `iconFor` |
| Logging / errors | `src/services/logging.ts`, `src/types/logging.ts` | `LOG_FILE`, `handleAsync`, `logError`; `Result<T>` type |
| Presentation helpers | `src/ui/panel.tsx`, `src/ui/syntax.ts`, `src/ui/theme.ts`, `src/constants/filetypes.ts`, `src/lib/filetypes.ts` | `SessionSidebar` and UI components, extension table (icons, kind), syntax style, scroll props and panel background derived from `context.theme` |
| Strings | `src/strings/` | `en.ts` / `es.ts` catalogs and `index.ts` (`MESSAGES`); `es` is typed against the English shape |
Dependency rule: `entry/state → services → helpers`; services report through `src/services/logging.ts`.
UI helpers, theme helpers, constants and strings never import fs, keymap or plugin entry. Visible UI text
always goes through `src/strings/`.
***
## Purpose of this guide
- Standardize plugin development on the OpenCode host API and the OpenTUI/SolidJS stack.
- Facilitate onboarding (Node + npm, local plugin folder, validation commands, real TUI test).
- Maintain quality (typecheck, vitest, biome, husky commit hook, CI, clean TUI log on every PR).
***
## Who it is for
- **Current team**: quick reference for processes and conventions.
- **New joiners**: onboarding (read in order 01 → 02 → 04).
- **External contributors**: how to contribute without breaking the TUI or the host contract.
***
## How to use this guide
### For new members
1. [Requirements](documentation/contributing/01-requirements.md) — Node 24+, npm, Git, OpenCode TUI with plugin support.
2. [Getting Started](documentation/contributing/02-getting-started.md) — clone, `npm install`, place the plugin folder, restart the TUI, validation commands.
3. [Workflow](documentation/contributing/04-workflow.md) — issue → branch → implement → validate → PR → QA → squash.
### For current members
- [Branching Strategy](documentation/contributing/05-branching.md) · [Commits](documentation/contributing/06-commits.md) · [Pull Requests](documentation/contributing/07-pull-requests.md).
- [AI Usage](documentation/contributing/20-ai.md) · [Frequently Asked Questions](documentation/contributing/21-faq.md).
***
## Table of Contents
| # | Section | Description |
| - | ------- | ----------- |
| 1 | [Requirements](documentation/contributing/01-requirements.md) | Node 24+, npm, Git, OpenCode TUI |
| 2 | [Getting Started](documentation/contributing/02-getting-started.md) | Clone, `npm install`, plugin folder, validation |
| 3 | [Team](documentation/contributing/03-team.md) | Roles, ownership and review responsibilities |
| 4 | [Workflow](documentation/contributing/04-workflow.md) | Issue → branch → implement → validate → PR → QA → squash |
| 5 | [Branching Strategy](documentation/contributing/05-branching.md) | Naming `Type/<issue>-short-description` from `develop` |
| 6 | [Commit Conventions](documentation/contributing/06-commits.md) | `#<issue> <type>(<scope>): <desc>` enforced by husky |
| 7 | [Pull Requests](documentation/contributing/07-pull-requests.md) | Title = branch, base `develop`, template, review, merge |
| 8 | [Code Style](documentation/contributing/08-code-style.md) | Biome format/lint, TypeScript conventions, module rules |
| 9 | [Documentation Guide](documentation/contributing/09-documentation-guide.md) | How to write and maintain docs in English |
| 10 | [Versioning](documentation/contributing/10-versioning.md) | Semver for `package.json` |
| 11 | [Releases](documentation/contributing/11-releases.md) | Version bump, tag and npm publish flow |
| 12 | [Runtime Configuration](documentation/contributing/12-runtime-configuration.md) | OpenCode config, commands, keymap and environment |
| 13 | [State and Storage](documentation/contributing/13-state-and-storage.md) | `layout` (memory) and `language` (persistent) storage keys |
| 14 | [Host API Upgrades](documentation/contributing/14-host-api-upgrades.md) | Tracking `@opencode/plugin` and `@opentui/*` peer versions |
| 15 | [Distribution](documentation/contributing/15-distribution.md) | Manual plugin folder copy and npm package |
| 16 | [Credentials](documentation/contributing/16-credentials.md) | No secrets or keys in the repo; npm/GitHub auth only |
| 17 | [Packages](documentation/contributing/17-packages.md) | `peerDependencies` vs `devDependencies` catalog |
| 18 | [Logs](documentation/contributing/18-logs.md) | `opencode.log` location and plugin error entries |
| 19 | [GitHub Configuration](documentation/contributing/19-github-config.md) | `.github/` map, CI workflow and repository settings |
| 20 | [AI Usage](documentation/contributing/20-ai.md) | `AGENTS.md`, `.opencode/skills` and `.opencode/commands` |
| 21 | [Frequently Asked Questions](documentation/contributing/21-faq.md) | Common problems and solutions |
| 22 | [Learn More](documentation/contributing/22-learn-more.md) | Technical index by goal |
Root overview: [`README.md`](README.md) · AI agent rules: [`AGENTS.md`](AGENTS.md)
