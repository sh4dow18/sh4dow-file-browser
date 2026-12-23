---
name: git-flow
description: Use when creating branches, commits, or PRs in sh4dow-file-browser for branch naming, conventional commits with scope, and PR targets.
license: MIT
compatibility: opencode
---

# Git Flow — git conventions only

This skill covers ONLY branch/commit/PR naming. It does NOT cover version bumping or code style.

## Order

1. Branch from an up-to-date `develop`: `Type/<issue>-short-description`, types `Feature|Fix|Refactor|Docs` capitalized. Description in English, lowercase, `-` separated (e.g. `Feature/123-player-offline-mode`). Exempt: `main`, `develop`, `release/*`, `hotfix/*`.
2. Conventional commit + issue: `#<issue> <type>(<scope>): <desc>` in lowercase English. Types `feat|fix|refactor|docs|style|test|chore`. **Scope mandatory** (it hardens the vague `feat/fix`): e.g. `#12 feat(preview): add image viewer`, `#34 fix(keymap): keep panel layer focused`. Branch `#` == commit `#`. `Docs/*` branches only accept `docs:`.
3. PR: title exactly = branch name; target `develop`; body per `pr-description`. Hooks: check `git config --get core.hooksPath` -> `.husky` (commit-msg blocks violations).
4. Merges: `develop` 1 approval, `main`/`release/*` 2 approvals. Squash and merge, delete the branch, sync local `develop`.
5. Never commit `node_modules/`, build artifacts or real `.env*` files.

## Naming

- Scope = plugin area: `browser|preview|editor|keymap|panel|auto-open|theming|qa|config`. E.g.: `#12 feat(preview): add image viewer`, `#34 fix(keymap): keep panel layer focused`.

## Verification

- `git log --oneline -5` shows `#<issue> type(scope): desc`; `git status` clean of artifacts; hooks active.

## Out of scope

- Do NOT bump versions here. See `version-tag`.
- Do NOT define QA here. See `apply-qa`.
- Do NOT define the PR body here. See `pr-description`.
