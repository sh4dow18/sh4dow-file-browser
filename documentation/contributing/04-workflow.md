# Workflow
> Full development cycle in sh4dow-file-browser: issue → branch → code + TUI test → commit → push → PR → review/QA → squash.
***
## Development flow diagram
```text
┌────────┐    ┌────────┐    ┌─────────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐
│ Issue  │───▶│ Branch │───▶│ Code +      │───▶│ Commit │───▶│ Push   │───▶│ PR     │───▶│ Review │───▶│develop │
│ (task) │    │(create)│    │ TUI test    │    │ (save) │    │(upload)│    │(create)│    │  + QA  │    │(update)│
└────────┘    └────────┘    └─────────────┘    └────────┘    └────────┘    └────────┘    └────────┘    └────────┘
                                                       │  Manual TUI + log  │
                                                       └────────────────────┘
```
***
## Release flow diagram
`develop` is the default branch; `main` receives checkpoints from `develop`.
```text
                      develop
                         │
                         │ checkpoint PR
                         ▼
                       main
                         │
                         ▼
              ┌─────────────────────┐
              │ CI + manual TUI QA  │
              └─────────┬───────────┘
                        │
            ┌───────────┴───────────┐
            ▼                       ▼
      ┌───────────┐           ┌─────────────┐
      │ Approved  │           │ Not approved│
      └─────┬─────┘           └──────┬──────┘
            ▼                        ▼
     ┌─────────────┐         Back to develop
     │ release/    │         to fix and repeat
     │ X.Y.Z       │
     └──────┬──────┘
            ▼
   Version, tag and npm
   publish (see 11-releases.md)
```
Release = merged PR + green CI + manual TUI verification. See [Releases](11-releases.md).
***
## Hotfix flow
If there is an error in the released plugin:
```text
Error in production
        │
        ├── Release is NOT the latest ──▶ Create branch from release/X.Y.Z
        │
        └── Release IS the latest ──────▶ Create branch from main
                                              │
                                              ▼
                                       ┌────────────────┐
                                       │ hotfix/X.Y.(Z+1)│
                                       └────────┬───────┘
                                                │
                                                ▼
                                     ┌──────────────────────┐
                                     │ CI + manual TUI QA   │
                                     └──────────┬───────────┘
                                                │
                                                ▼
                                       ┌────────────────┐
                                       │ release/       │
                                       │ X.Y.(Z+1)      │
                                       └────────────────┘
```
`hotfix/*` branches are exempt from the `Type/<issue>-...` naming rule.
***
## Detailed steps
### 1. Issue
All work starts with an issue (bug, feature or task) in English and at process level. The repo skills define the formats: `issue-bug`, `issue-feature`, `issue-task` in `.opencode/skills/`.
Always identify the affected area through the **Objective** checkboxes:
- File Explorer
- Preview
- Editor
- Keymap
- Session Panel
- Auto-open
- Theming/Icons
- General
### 2. Branch
```bash
git checkout develop
git pull origin develop
git checkout -b Feature/12-preview-image-cache
```
See [Branching Strategy](05-branching.md).
### 3. Code
Develop the change around `tui.tsx` and the layered `src/` modules, following [Code Style](08-code-style.md) and the matching `.opencode/skills/` skill (`ts-format`, `tsx-structure`, `plugin-architecture`, `tui-theming`, `error-handling`, `a11y`, `vitest-unit-testing`):
- `tui.tsx`: `Plugin.define` setup, keymap layers (panel layer priority 120 while focused; global `<leader>s` layer) and auto-open on `session.viewed` / `session.created`.
- `src/ui/panel.tsx`: `SessionSidebar` panel component and UI pieces in `src/ui/`.
- `src/services/`: filesystem services (`entries.ts` `listEntries`, `git.ts` `.gitignore`/branch, `preview.ts` `loadPreview`, `text.ts` `readTextLimited`/`saveText`, `open.ts` `openPath`, `logging.ts`).
- `src/lib/`, `src/state/module.ts`, `src/constants/`, `src/types/`, `src/strings/`: pure helpers, controller/language signals, constants, types and localized strings.
- `test/`: Vitest tests.
> Before committing, run the automated checks and test the touched flow in the real TUI, then check the log:
```bash
npm run typecheck
npm test
npm run lint
```
### 4. Commit
```bash
git add .
git commit -m "#12 feat(preview): add image viewer"
```
See [Commit Conventions](06-commits.md).
### 5. Push
```bash
git push origin Feature/12-preview-image-cache
```
### 6. Pull Request
Create the PR on GitHub against `develop` per [Pull Requests](07-pull-requests.md):
- **Title**: exact branch name.
- **Description**: full body per the `pr-description` skill (`User Story`, `Description`, `Changes made`, `How to test`, `Acceptance Criteria`, `Screenshots`).
### 7. Review
- Automatic: `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck` and `npm test`; the local `.husky/commit-msg` hook validates the commit format.
- Reviewer checks the diff and conventions, then walks the affected flow in the real OpenCode TUI and inspects `opencode.log`.
- Observations use the format in [Pull Requests](07-pull-requests.md).
### 8. QA + Merge
1. QA runs in the real TUI: panel open/close, keys and clicks, preview, edit/save, both languages, narrow/short terminal, transparent theme if available.
2. Verify `opencode.log` has `stage=setup` clean and no reconciler or render errors.
3. After approval → **Squash and Merge** to `develop` → delete the branch.
***
## Main branches
| Branch | Purpose |
| ------ | ------- |
| `main` | Latest stable checkpoint from `develop` |
| `develop` | Active development base (default branch) |
| `Feature/*` | New features |
| `Fix/*` | Bug fixes |
| `Refactor/*` | Refactoring without behavior change |
| `Docs/*` | Documentation only |
| `release/*` | Release checkpoint (exempt from naming rule) |
| `hotfix/*` | Urgent production fix (exempt from naming rule) |
***
## Quick flow (summary)
```bash
# 1. Update develop
git checkout develop && git pull

# 2. Create branch
git checkout -b Feature/12-preview-image-cache

# 3. Develop and validate
npm run typecheck && npm test && npm run lint
# ...then test the real TUI and opencode.log

# 4. Commit and push
git add . && git commit -m "#12 feat(preview): add image viewer"
git push origin Feature/12-preview-image-cache

# 5. Create PR on GitHub against develop (full body per pr-description)

# 6. Review + manual QA → squash merge → delete branch
git branch -d Feature/12-preview-image-cache
```
