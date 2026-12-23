---
name: apply-qa
description: Use when running exhaustive QA on the active branch of sh4dow-file-browser with manual TUI verification plus opencode.log checks, no code changes, and a final report with user-gated approval and squash merge.
license: MIT
compatibility: opencode
---

# Apply QA — single pass over the active branch

This skill covers ONLY exhaustive QA on the currently active branch of the plugin, using manual TUI verification and the OpenCode log. It does NOT edit code, switch branches, or define fixes.

## Rules

- Always applies to the active branch. Never test another branch unless the user names it explicitly.
- Before testing, identify the PR for the branch (`list_pull_requests` + `pull_request_read get`) and read its existing observations (`get_comments` + `get_reviews` + `get_review_comments`). If observations exist, the pass scope is ONLY their recheck plus minimal regression of the affected flow; if none exist, scope is everything in the PR. In both cases run one exhaustive pass: plan the whole route up front (log baseline -> PR scope -> observations -> review of the diff -> manual TUI walk -> cleanup -> report); no intermediate confirmations unless a real blocker appears.
- No intermediate reports: even if errors are found, note them silently and keep going. Deliver the full report only at the end of the single pass.
- Scope: PR body plus `git diff --name-only origin/develop...HEAD`; record base/head/SHA and file count. Change/load check: saving `tui.tsx` triggers hot reload, so confirm via the log that the plugin loads without parse/setup errors; run the repo's typecheck/lint/tests only if they exist and without broadening scope.
- TUI verification replaces browser tooling: drive the real OpenCode TUI panel (keys and clicks), watch the visible UI text (English default, Spanish with the `t` key), and inspect `C:\Users\ramgi\.local\share\opencode\log\opencode.log` (`stage=setup` clean, no reconciler or render errors) after each reload. If the panel closes or breaks, reopen it (`<leader>s` or a session event) and continue; never abort the pass.
- Shell is PowerShell: no `wc` (use `Measure-Object`), no heredoc (`<<`); write scripts with the file tool and run `python`, not `python3`.
- Flow coverage: auto-open on `session.viewed`/`session.created`, tree navigation, expand/collapse, preview (text/image/code), edit and save, cancel edit, open externally, resize narrow/short, global `<leader>s` layer, panel layer while focused, errors (missing path, unreadable folder, read-only file). Do not skip flows that look read-only.
- No default user credentials exist; ask once at the start only if a flow needs input. Never invent data.
- Real data with cleanup: create temporary files/folders under the approved temp directory (`C:\Users\ramgi\AppData\Local\Temp\opencode`) with a `QA_` prefix, create -> test -> delete, and confirm the base listing is restored. Never delete shared user files; document such limits.
- Hardening pass: empty folders, huge files (check `PREVIEW_LINES`/`PREVIEW_COLS` behavior), binary files, non-UTF8 or very long names, spaces/Unicode paths, permission denied, corrupted storage state. Nothing may crash the plugin or close the TUI; rejections show friendly Spanish text in the status line/dialog, no raw stack, no new log errors. Clean created data and confirm the base state.
- Evidence: cite log lines/levels, exact paths, session IDs, key sequence, terminal size, and active theme. Leave no `QA_*` files unless deletion was explicitly authorized.
- Same pass includes a11y: keyboard-only run of every action, visible ordered focus, contrast in current theme, localized text for async states. Run `npx vitest run` if tests exist.
- Never edit code. QA only.

## Report and close

- Report only errors with: panel area, steps, behavior found, impact, expected behavior. Include exact UI messages, paths, log lines, terminal size, and theme.
- At close of the single pass deliver in chat: load/log check, applied scope (observations recheck or full review), verified items one by one, numbered findings, and non-verifiable limits. Then provide the exact copyable PR comment text.
- If findings exist, do not announce them or request changes mid-pass; report at close and wait for the user to confirm or add manual checks.
- PR observations only in project format: one general comment `# Observaciones (DD de Mes del YYYY HH:MMam/pm)`, then `## Ubicación / Sección` and `### Categoría`, one bullet per observation with the 3 elements. No free text.
- If there are observations, request changes (`REQUEST_CHANGES`), never approve.
- Never approve directly. Even with no observations, ask the user for authorization to approve.
- Publish the comment and review only with explicit user OK; never auto-publish.
- If the user approves at the end, accept the PR, squash and merge, and delete the branch after the merge succeeds.

## Out of scope

- Do NOT edit code or fix findings. See `error-handling` and `plugin-architecture`.
- Do NOT invent credentials or switch branches.
- Do NOT define branch/commit conventions here. See `git-flow`.
