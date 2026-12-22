---
name: git-flow
description: Use when creating branches, commits, or PRs in sh4dow-file-browser for branch naming, conventional commits with scope, and PR targets.
license: MIT
compatibility: opencode
---

# Git Flow — git conventions only

This skill covers ONLY branch/commit/PR naming. It does NOT cover version bumping or code style.

## Orden

1. Branch desde `develop` actualizado: `Tipo/<issue>-short-description`, tipos `Feature|Fix|Refactor|Docs` capitalizados. Descripción en inglés, lowercase, `-` separado (ej `Feature/123-player-offline-mode`). Exentos: `main`, `develop`, `release/*`, `hotfix/*`.
2. Commit conventional + issue: `#<issue> <tipo>(<scope>): <desc>` en inglés lowercase. Tipos `feat|fix|refactor|docs|style|test|chore`. **Scope obligatorio** (endurece el `feat/fix` vago): ej `#12 feat(preview): add image viewer`, `#34 fix(keymap): keep panel layer focused`. Branch `#` == commit `#`. Ramas `Docs/*` solo aceptan `docs:`.
3. PR: título exactamente = branch name; target `develop`; body según `pr-description`. Hooks: verificar `git config --get core.hooksPath` → `.husky` (commitlint conventional + `commit-msg` bloquea violación).
4. Merges: `develop` 1 approval, `main`/`release/*` 2 approvals. Squash and merge, borrar rama, sync `develop` local.
5. Nunca commitear `node_modules/`, artefactos de build ni `.env*` reales.

## Naming

- Scope = área del plugin: `browser|preview|editor|keymap|panel|auto-open|theming|qa|config`. Ej: `#12 feat(preview): add image viewer`, `#34 fix(keymap): keep panel layer focused`.

## Verificación

- `git log --oneline -5` muestra `#<issue> tipo(scope): desc`; `git status` limpio de artefactos; hooks activos.

## Out of scope

- Do NOT bump versions here. See `version-tag`.
- Do NOT definir QA aquí. See `apply-qa`.
- Do NOT definir PR body aquí. See `pr-description`.
