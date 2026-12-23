# GitHub Configuration (.github/)

> What exists in `.github/` and `.husky/` today, and what is only planned.

---

## Structure (current)

```text
.github/
└── workflows/
    └── ci.yml              # typecheck + tests on PRs and pushes to develop/main
.husky/
├── commit-msg              # Local hook: #<issue> <type>(<scope>): <desc>
└── _/                      # Husky runtime scripts (generated)
```

There is no `pull_request_template.md`, no `ISSUE_TEMPLATE/`, and no other workflow YAML in the
repository. Do not document or rely on those as if they existed.

---

## Workflows

### `ci.yml`

- Triggers: `pull_request` (any branch) and `push` to `develop` and `main`.
- Runner: `ubuntu-latest`, Node 24 with npm cache.
- Steps: `npm ci` → `npm run typecheck` (`tsc --noEmit`) → `npm test` (`vitest run`).
- It does **not** run `npm run lint` or `npm run format`; run `npm run lint` locally before pushing.

---

## Local hooks (husky)

`package.json` defines `"prepare": "husky"`, which sets `core.hooksPath` to `.husky/_` on
`npm install`. `.husky/commit-msg` validates the first line of every commit message:

```text
^#[0-9]+ (feat|fix|refactor|docs|style|test|chore)\([a-z-]+\): .+
```

- `Merge*`, `Revert*`, `fixup!*` and `squash!*` messages pass untouched.
- Failure prints `commit-msg: expected '#<issue> <type>(<scope>): <description>'` and exits 1.
- Scope is mandatory; branch and commit must reference the same issue number.
- Check with `git config --get core.hooksPath` (expect `.husky/_`). If the hook did not run, run
  `npm install` (or `npx husky`) once.

See [Commits](06-commits.md) for the message convention.

---

## Project board

The GitHub Project **Sh4dow File Browser** uses GitHub's built-in **Auto-add** workflow to add new
issues to the board. It is configured on GitHub, not in files under `.github/`; there is no workflow
YAML for the board in this repository.

---

## Planned (not in the repo yet)

| Item | Purpose |
| ---- | ------- |
| `commitlint.yml` | Server-side check of commit messages and PR title = branch name |
| `branch-lint.yml` | Enforce `^(Feature|Fix|Refactor|Docs)/[0-9]+-[a-z0-9-]+$` |
| `auto-assign.yml` | Reviewer/assignee and labels from the linked issue |
| `pull_request_template.md` | PR body checklist per [Pull Requests](07-pull-requests.md) |
| `ISSUE_TEMPLATE/` | Bug, feature and task forms |

Rule of thumb: server-side enforcement exists only for what `ci.yml` runs. Branch naming, commit
format and PR title are checked by the local hook and by reviewers until the planned workflows land.
