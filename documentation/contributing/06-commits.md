# Commit Conventions

> Format, types and best practices in sh4dow-file-browser.

---

## Message format

```text
#<issue> <type>(<scope>): <description>
```

The scope is mandatory (see `AGENTS.md` and `.opencode/skills/git-flow/SKILL.md`).

### Examples

```text
#12 feat(preview): add image viewer
#34 fix(keymap): keep panel layer focused
#3 refactor(panel): extract session sidebar helpers
#56 docs(contributing): update commit guide
#3 style(panel): keep the background transparent while the project is closed
#3 chore(config): prepare package metadata for npm publishing
```

Real commits from this repo also follow the format:

```text
#3 chore(config): prepare package metadata for npm publishing
#3 docs(skills): rename apply-qa skill to qa
#3 style(browser): apply ts and tsx structure skills across modules
```

---

## Commit types

| Type | Purpose | Example |
| ---- | ------- | ------- |
| `feat` | New feature | `#12 feat(preview): add image viewer` |
| `fix` | Bug fix | `#34 fix(keymap): keep panel layer focused` |
| `refactor` | Refactoring without behavior change | `#3 refactor(panel): extract session sidebar helpers` |
| `docs` | Documentation changes | `#56 docs(contributing): update commit guide` |
| `style` | Formatting or visual tweak without logic change (Biome, theme tokens) | `#3 style(panel): keep the background transparent` |
| `test` | Add or modify tests | `#41 test(lib): cover gitignore parsing` |
| `chore` | Maintenance | `#3 chore(config): prepare package metadata for npm publishing` |

### Scopes

Scope names the plugin area: `browser|preview|editor|keymap|panel|auto-open|theming|qa|config`.

| Scope | Area |
| ----- | ---- |
| `browser` | Project tree, navigation and filtering |
| `preview` | Text, image, video and markdown preview |
| `editor` | Inline editing and saving |
| `keymap` | Panel and global keymap layers |
| `panel` | Panel layout, focus and session panel slot |
| `auto-open` | Auto-open on session events |
| `theming` | Theme tokens, colors and icons |
| `qa` | QA passes and skills |
| `config` | Scripts, package metadata, tooling and CI |

---

## Rules

1. **Always include the issue number at the start** (`#123 ...`, never without `#`).
2. **Scope is mandatory**: `type(scope):` with a lowercase, hyphenated scope.
3. **One commit = one logical change** (don't mix feature + fix in one).
4. **Descriptive message** (`#34 fix(keymap): keep panel layer focused`, not `#34 fix(keymap): change code`).
5. **In English**, lowercase after the type, no trailing period.
6. **The issue number must match the branch** (`Fix/34-...` only takes `#34 ...`), and `Docs/*` branches only take `docs:` commits.

---

## Automatic validation

The repo ships a local Husky hook, `.husky/commit-msg`, installed by `npm install` through `prepare: husky`.

- First line must match `^#[0-9]+ (feat|fix|refactor|docs|style|test|chore)\([a-z-]+\): .+`.
- Exempt first lines: `Merge...`, `Revert...`, `fixup!...`, `squash!...`.
- Failed validation blocks the commit with `commit-msg: expected '#<issue> <type>(<scope>): <description>'`.

There is no commitlint workflow in `.github/workflows/` today; CI (`.github/workflows/ci.yml`) runs typecheck and tests only. Keep the squash-merge title in the same format.

---

## What NOT to commit

| File / Folder | Reason |
| ------------- | ------ |
| `node_modules/` | Dependencies (gitignored) |
| `coverage/` | Coverage output (gitignored) |
| Real `.env*` files or tokens | Credentials and secrets |
| Local logs or temporary `QA_*` files | Local test artifacts |
| Personal editor or OpenCode config | Machine-specific setup |

---

## Verify before committing

- [ ] `npm run typecheck`, `npm test` and `npm run lint` green
- [ ] Touched flow tested manually in the real OpenCode TUI
- [ ] `opencode.log` has `stage=setup` clean and no reconciler or render errors
- [ ] New or changed visible text added to `strings.ts` in English and Spanish
- [ ] Message follows `#<issue> <type>(<scope>): <desc>` in English
- [ ] No secrets or temporary files included
- [ ] The commit is atomic (a single logical change)
