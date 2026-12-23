# Development Team

> sh4dow-file-browser: sh4dow18 (owner). Small, single-maintainer project; issues, branches and PRs follow the conventions in this folder and every UI change gets a manual TUI check.

---

## Roles

| Role | Responsibility |
| ---- | -------------- |
| Owner (`sh4dow18`) | Repository administration, reviews, merges, releases and npm publishing |
| Contributor | Issue, branch, code, tests and PR with TUI evidence |
| Reviewer / QA | Diff review, manual TUI pass and `opencode.log` check |

---

## Working agreements

- All work starts from an issue (bug, feature or task) and a branch from `develop` (see [Branching Strategy](05-branching.md)).
- The plugin is the product: a file explorer panel for the OpenCode TUI loaded from `~/.config/opencode/plugins/sh4dow-file-browser/`.
- Code, comments, docs, branches, commits, PRs and issues are in English; visible UI strings are localized through `strings.ts` (English default, Spanish with `t`).
- QA is manual in the real TUI plus the OpenCode log; no backend services are involved.
