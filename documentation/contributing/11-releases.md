# Releases

> How to cut a release of `sh4dow-file-browser`: freeze the version, QA, publish to npm and create the GitHub release.

---

## When

- Every batch of merged PRs: PR `develop → main` → QA → `release/X.Y.Z` branch.
- Hotfix: from `main` (or `release/X.Y.Z` if it is not the latest) → `hotfix/X.Y.(Z+1)` → QA → `release/X.Y.(Z+1)`.

---

## Step by step

### 1. Freeze the version

On the `release/X.Y.Z` branch, bump the version (see [Versioning](10-versioning.md)):

```sh
npm version X.Y.Z --no-git-tag-version
```

Commit with the project format, e.g. `#<issue> chore(config): release X.Y.Z`.

### 2. QA

Run the repo checks:

```sh
npm run typecheck
npm test
npm run lint
```

Then in the real OpenCode TUI:

- Save `tui.tsx` and check `C:\Users\ramgi\.local\share\opencode\log\opencode.log` (`stage=setup` clean, no reconciler or render errors).
- Manual checklist from the `qa` skill: auto-open on `session.viewed`/`session.created`, `<leader>s`, tree navigation, preview (text/image/video), edit + `Ctrl + S` save, cancel edit, open externally, markdown preview `m`, language toggle `t`, help `?`, narrow/short resize.
- English and Spanish UI text both readable.

### 3. Publish to npm

Confirm the package contents first:

```sh
npm pack --dry-run
# Expected: package.json, README, LICENSE and the 7 files listed in package.json "files"
```

Then publish (credentials in [Credentials](16-credentials.md)):

```sh
npm publish
```

Peer dependencies (`@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js`) are provided by the OpenCode host and are not bundled.

CI (`.github/workflows/ci.yml`) only runs `npm ci`, `npm run typecheck` and `npm test`; publishing is manual.

### 4. Create the release on GitHub

1. GitHub → Releases → **Draft a new release**.
2. Tag `vX.Y.Z` (only from the UI, target `release/X.Y.Z`).
3. **Generate release notes** → reorganize by category (`feat`/`fix`/`refactor`/`docs`/`style`/`test`/`chore`).
4. Add the publication date and the npm version published.
5. Publish the release.

### 5. Verify the published artifact

- Install from the local plugin folder path (see [Distribution](15-distribution.md)) or from the published package.
- Reopen the panel with `<leader>s` and confirm the version in `package.json` matches the tag.

---

## Pre-release (no full QA)

If a build must go out before full QA:

- Branch `release/X.Y.Z-Alpha`, tag `vX.Y.Z-Alpha`.
- Publish to npm with a non-default dist-tag: `npm publish --tag next`.
- Mark the GitHub release as a pre-release in the notes.
- The next stable release must pass full QA.

---

## Notes

- The tag must match `package.json` `version`.
- **Never** create tags from the command line.
- There is no signing keystore or store track; distribution is npm + folder install.
- Rollback: `npm unpublish sh4dow-file-browser@X.Y.Z` (within npm policy limits) or publish a patch, and mark the GitHub release as pre-release/older.
