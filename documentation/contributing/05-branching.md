# Branching Strategy

> Naming convention and branching flow in sh4dow-file-browser.

---

## Base branch

The default branch and main development branch is **`develop`**. All branches start from `develop` and merge back into it.

```text
develop ─────●─────●─────●─────●─────●─────●─────●──────
               \         /       \         /
                ●───────●         ●───────●
             Feature/12        Fix/34
```

---

## Naming convention

### General format

```text
Type/<issue>-short-description
```

### Branch types

| Type | Purpose | Example |
| ---- | ------- | ------- |
| `Feature/` | New features | `Feature/12-preview-image-cache` |
| `Fix/` | Bug fixes | `Fix/34-keymap-panel-layer-focus` |
| `Refactor/` | Refactoring without behavior change | `Refactor/3-tui-hardening-audit-fixes` |
| `Docs/` | Documentation only | `Docs/56-update-contributing-guide` |

> **Docs note:** in `Docs/123-...` branches only `#123 docs: ...` commits are allowed.

### Naming rules

1. **Always include the issue number**.
2. Short description: maximum 4-5 words.
3. Separator: hyphen `-` between words.
4. No special characters: only letters, numbers and hyphens.
5. Lowercase in the description; the type keeps its capital letter (`Feature`, `Fix`, `Refactor`, `Docs`).

Formal pattern: `^(Feature|Fix|Refactor|Docs)/[0-9]+-[a-z0-9-]+$`

### Examples

```text
Feature/12-preview-image-cache
Fix/34-keymap-panel-layer-focus
Refactor/3-tui-hardening-audit-fixes
Docs/56-update-contributing-guide
Fix/57-escape-closes-dialog-focus
Feature/58-markdown-preview-toggle
```

---

## Create a branch

```bash
git checkout develop
git pull origin develop
git checkout -b Feature/12-preview-image-cache
git branch  # should show * Feature/12-preview-image-cache
```

---

## Sync with develop

```bash
git checkout develop
git pull origin develop
git checkout Feature/12-preview-image-cache
git merge develop
```

Or with rebase:

```bash
git checkout Feature/12-preview-image-cache
git rebase develop
```

---

## After the merge

```bash
git checkout develop
git pull origin develop
git branch -d Feature/12-preview-image-cache
git push origin --delete Feature/12-preview-image-cache
```

---

## Validation

Branch names are checked in review; the repo has no `branch-lint` workflow today. What runs automatically:

| Where | File | When it validates |
| ----- | ---- | ----------------- |
| GitHub Actions | `.github/workflows/ci.yml` | On PRs and pushes to `develop`/`main`: `npm ci`, `npm run typecheck`, `npm test` |
| Local Git hook | `.husky/commit-msg` | Every commit (installed by `npm install` via `prepare: husky`); format `#<issue> <type>(<scope>): <desc>` |

```bash
^(Feature|Fix|Refactor|Docs)/[0-9]+-[a-z0-9-]+$
# Valid:   Feature/12-preview-image-cache
# Invalid: feature/12-preview-image-cache (lowercase type), Feature/preview-image-cache (missing issue),
#          Feature/#12-preview-image-cache (with #)
```

Exempt: `main`, `develop`, `release/*`, `hotfix/*`.

Rename without losing commits: `git branch -m Old New && git push -u origin New && git push origin --delete Old` (if a PR already exists, open a new one).

---

## Protected branches

Per `AGENTS.md`:

| Branch | Protection |
| ------ | ---------- |
| `develop` | PR + at least 1 approval |
| `main` | PR from `develop` + 2 approvals |
| `release/*` | 2 approvals |

---

## Common mistakes

| Mistake | Fix |
| ------- | --- |
| Creating branch from `main` | `git checkout -b Feature/12-desc develop` |
| Forgetting the issue number | Rename: `git branch -m Feature/desc Feature/12-desc` |
| Lowercase type (`feature/...`) | Rename to `Feature/...` |
| Conflict with `develop` | Merge or rebase `develop` first |
| Push without upstream | `git push -u origin Feature/12-desc` |
