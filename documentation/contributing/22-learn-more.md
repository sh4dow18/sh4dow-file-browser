# Learn More

> End of general information. Where to go next for sh4dow-file-browser.

If you made it this far, you have already reviewed [CONTRIBUTING.md](../../CONTRIBUTING.md) and the
contributing guides. There is no separate `documentation/technical/` tree: the technical reference
is the source modules plus the `.opencode/skills` catalog.

---

## Technical reference by area

| Area | Where |
| ---- | ----- |
| Panel UI, keymap, auto-open | `tui.tsx`, `a11y`, `tsx-structure`, `opencode-bridge` |
| Pure helpers and tests | `lib.ts`, `test/lib.test.ts`, `vitest-unit-testing`, `pagination-filtering`, `search-filter-pattern` |
| Fs services | `files.ts`, `error-handling` |
| Logging and `Result` | `logging.ts`, [Logs](18-logs.md) |
| Extension table and icons | `filetypes.ts` |
| Syntax style, scroll and background | `syntax.ts`, `tui-theming` |
| UI strings (en/es) | `strings.ts`, `test/strings.test.ts` |
| Architecture and imports | `plugin-architecture`, `srp-audit` |
| Code style | `ts-format`, `tsx-structure` |
| Git, issues, PRs, QA | `git-flow`, `issue-flow`, `issue-bug`, `issue-feature`, `issue-task`, `pr-description`, `qa` |

Skill files live in `.opencode/skills/<name>/SKILL.md`; see [AI Usage](20-ai.md) for the full table.

---

## Repository structure

```text
sh4dow-file-browser/
├── AGENTS.md              # Agent conventions (stack, validation, architecture, git guardrails)
├── README.md              # Install, features, scripts
├── package.json           # Scripts, host peerDependencies, devDependencies, files
├── tui.tsx                # Plugin entry, panel component and keymap commands
├── lib.ts                 # Pure helpers (tree flattening, clipping, file head, gitignore)
├── files.ts               # Filesystem services
├── logging.ts             # LOG_FILE, Result, logError, handleAsync
├── syntax.ts              # Syntax style, scroll props, panel background
├── filetypes.ts           # Extension table, icons, derived sets
├── strings.ts             # English and Spanish UI catalogs
├── test/                  # Vitest tests (lib.test.ts, strings.test.ts)
├── .github/workflows/     # ci.yml (typecheck + tests)
├── .husky/commit-msg      # Commit message hook
├── .opencode/skills/      # 18 project skills
├── .opencode/commands/    # telemetry-report, telemetry-inspect
└── documentation/contributing/  # These guides
```

---

## Adding new documentation

1. Create the file in `documentation/contributing/...` following the numeric prefix order.
2. Update the tables in this file.
3. Update the link in `CONTRIBUTING.md` if applicable.
