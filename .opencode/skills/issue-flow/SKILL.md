---
name: issue-flow
description: Use when working an issue end-to-end in sh4dow-file-browser from creation through branch, commits, PR, QA, and merge.
license: MIT
compatibility: opencode
---

# Issue Flow — end-to-end issue lifecycle only

This skill covers ONLY orchestrating the full lifecycle in order. It does NOT replace the atomic skills it chains.

Trigger phrases: "work issue #X", "take this issue end to end", "run the full issue flow".

## Order (never skip, never reorder)

1. **Issue**: generate markdown with `issue-bug` / `issue-feature` / `issue-task` (Objective: `Request content, Suggestions, Local pipeline, Admin/UI, API, Packaging, General`). Create it on GitHub, take the real `#`. Never invent numbers.
2. **Branch**: from up-to-date `develop` (`git checkout develop && git pull`), create `Type/<issue>-short-description` per `git-flow` (`Feature|Fix|Refactor|Docs`, mandatory scope in commits).
3. **Implement**: per `AGENTS.md` - todo vive en `tui.tsx`: componentes OpenTUI, estado SolidJS e IO de Node separados; el panel solo usa la API de `@opencode/plugin/tui`. Texto visible de la UI en español; sin secretos hardcodeados.
4. **Commits**: `#<issue> type(scope): desc` in lowercase English per `git-flow`. Branch `#` == commit `#` == issue `#`. CI `commitlint.yml` + `branch-lint.yml` block violations.
5. **PR**: push, open a PR titled exactly = branch name, target `develop`, body per `pr-description`. Never assign Reviewers/Assignees/Labels by hand (`auto-assign.yml` requests/copies them).
6. **QA**: log del TUI sin errores de setup/reconciler y prueba manual del flujo afectado en el panel real (teclas, clics, archivos). Report only in project format. `REQUEST_CHANGES` if there are findings. Never approve without explicit authorization.
7. **Merge**: after approval + green CI, squash and merge, delete the branch, sync local `develop`. Version/release per `version-tag` and `release` when applicable.

## Rules

- Never commit directly to `develop`/`main`.
- Branch `#` == commit `#` == issue `#`, always.
- No mandatory local hooks in this repo: CI (`ci.yml`, `branch-lint.yml`, `commitlint.yml`) is the gate.
- Log del TUI limpio y prueba manual green before requesting review.

## Verification

- Issue exists with the real `#`; branch/commits/PR linked; QA reported; merge only with approval.

## Out of scope

- Do NOT define branch/commit naming here. See `git-flow`.
- Do NOT define issue markdown here. See `issue-bug`, `issue-feature`, `issue-task`.
- Do NOT define the PR body here. See `pr-description`.
- Do NOT define versioning here. See `version-tag`.
