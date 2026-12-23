# Pull Requests

> How to create, review and merge PRs in sh4dow-file-browser.

---

## Create a PR

PRs are **always created from the GitHub interface**:

1. Push your branch to the remote.
2. GitHub → Pull requests → New pull request.
3. Base: `develop`; compare: your branch.
4. Title = **exact branch name** (e.g. `Feature/12-preview-image-cache`).
5. Description = full body per `.opencode/skills/pr-description/SKILL.md` (**do not delete sections**).
6. Create pull request.

---

## PR description

There is no `.github/pull_request_template.md` or PR template file yet; the body follows `.opencode/skills/pr-description/SKILL.md`:

```markdown
# Pull Request

## User Story (As/I want/So that)

## Description
## Changes made
## How to test
## Acceptance Criteria
## Screenshots (if applicable)
```

| Section | Required |
| ------- | -------- |
| User Story | Yes (`As / I want / So that`) |
| Description | Yes |
| Changes made | Yes (`- ` list) |
| How to test | Yes (steps `1. 2. 3.` in the TUI) |
| Acceptance Criteria | Yes (`- [ ]` checklist) |
| Screenshots | Only if applicable (terminal capture or log evidence) |

Write process level: what the user can now do in the panel and how to verify it; no method names, no secrets, no invented changes. Base the body on the real diff against `develop`.

### Example

```markdown
# Pull Request

## User Story (As/I want/So that)

**As** a developer browsing a repository
**I want** image files previewed inside the panel
**So that** I can check assets without leaving OpenCode

## Description

The panel preview now renders png, jpg, jpeg, gif and webp images, cached by file mtime; text preview and inline editing stay unchanged.

## Changes made

- Image preview branch using the `image` primitive
- Size and extension guard with a localized status message
- Vitest coverage for the preview helper

## How to test

1. Open the panel with `<leader>s`
2. Select a png, jpg, gif and webp file in the tree
3. Press `t` and confirm the status text switches language
4. Resize the terminal short and narrow and confirm the preview stays usable

## Acceptance Criteria

- [ ] Images preview in the panel
- [ ] Unsupported or unreadable files show a localized error without closing the panel
- [ ] `npm run typecheck`, `npm test` and `npm run lint` pass

## Screenshots (if applicable)

Terminal capture attached (optional).
```

---

## Review process

### 1. Automatic checks

| Check | Workflow | What it does |
| ----- | -------- | ------------ |
| CI | `.github/workflows/ci.yml` | `npm ci`, `npm run typecheck`, `npm test` on PRs and pushes to `develop`/`main` |
| Commit-msg hook | `.husky/commit-msg` | Local hook: `#<issue> <type>(<scope>): <desc>` format |

The PR is not merged if a required check fails. There are no commitlint, branch-lint or auto-assign workflows in the repo today; reviewers and labels are set by hand.

### 2. Code review

- At least **1 approval** on `develop`; **2 approvals** on `main` and `release/*` (`AGENTS.md`), enforced by the `develop-approval` and `main-release-approval` rulesets, which admins bypass.
- GitHub never allows approving your own PR, admin or not: an admin merges their own PR, and any other contributor needs an approval from someone else (an admin when the author is not one).
- Reviewer verifies quality, conventions (`ts-format`, `tsx-structure`, `tui-theming`, `error-handling`, `a11y`, `plugin-architecture`) and absence of regressions.
- Reviewer runs the affected flow in the real OpenCode TUI and checks `opencode.log` (`stage=setup` clean, no reconciler or render errors).

---

## PR observations

When there are points to fix, the reviewer leaves **a single general comment** in the standard format. No scattered or inline-only observations.

### Required format

```markdown
# Observations (DD Month YYYY HH:MMam/pm)
During the review of the changes made in this Pull Request, the following points that must be addressed were identified.

## [Location / Section]

### [Category]

- [Description: what was found, what problem it causes and what is expected.]
```

Most common categories: Functionality, Keymap, Rendering, Theming, Error Handling, Architecture, Tests, Translations.

### Rules

1. One observation per bullet, with the 3 elements (found → problem → expected).
2. Be specific: panel area, key sequence, terminal size, active theme, log line or criterion that fails.
3. Include `opencode.log` lines or exact UI messages when they help reproduce the issue.
4. If there are no observations, the comment is not left: approve directly. Agent-run QA still follows `qa`: it never approves without explicit user authorization.
5. If there are observations, request changes and don't approve until they are re-validated (new header with date/time).

---

## Merge a PR

Recommended method: **Squash and Merge** (clean history) → delete the branch:

```bash
git checkout develop
git pull origin develop
git branch -d Feature/12-preview-image-cache
```

---

## PR size

| Size | Lines | Example |
| ---- | ----- | ------- |
| Small | 1-100 | Keymap focus fix |
| Medium | 100-500 | Preview feature with tests and strings |
| Large | 500+ | Panel refactor (avoid; split) |

---

## Common mistakes

| Mistake | Fix |
| ------- | --- |
| PR against wrong branch | Close and reopen against `develop` |
| Title not equal to the branch name | Edit the title to the exact branch name |
| Missing required body sections | Complete all sections from `pr-description` |
| No TUI evidence | Run the flow in the real TUI and cite the steps and log |
| Conflicts | Rebase with `develop` and push |
