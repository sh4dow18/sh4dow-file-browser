# Releases
> How to cut a release of `sh4dow-file-browser`: freeze the version, QA, build the artifact, create the GitHub release and publish to the npm registry. The agent flow lives in the `release` and `publish` skills.
***
## When
- Every batch of merged PRs: PR `develop → main` → QA → `release/X.Y.Z` branch.
- Hotfix: from `main` (or `release/X.Y.Z` if it is not the latest) → `hotfix/X.Y.(Z+1)` → QA → `release/X.Y.(Z+1)`.
***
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
- Save a source file (`tui.tsx` or a `src/` module) and check `C:\Users\ramgi\.local\share\opencode\log\opencode.log` (`stage=setup` clean, no reconciler or render errors).
- Manual checklist from the `qa` skill: auto-open on `session.viewed`/`session.created`, `<leader>s`, tree navigation, preview (text/image/video), edit + `Ctrl + S` save, cancel edit, open externally, markdown preview `m`, language toggle `t`, help `?`, narrow/short resize.
- English and Spanish UI text both readable.
### 3. Build the artifact
Confirm the package contents, then build the tarball that will be attached to the release and published:
```sh
npm pack --dry-run
# Expected: package.json, README, LICENSE and the entries listed in package.json "files" (`tui.tsx` and `src/`)

npm pack
# Output: sh4dow-file-browser-X.Y.Z.tgz
```
Peer dependencies (`@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js`) are provided by the OpenCode host and are not bundled.
CI (`.github/workflows/ci.yml`) only runs `npm ci`, `npm run typecheck` and `npm test`; releasing and publishing are manual.
### 4. Create the release on GitHub
Either the GitHub UI (Releases → **Draft a new release**) or the CLI works:
1. Tag `vX.Y.Z`, target `release/X.Y.Z`.
2. Generate the notes → reorganize by category (`feat`/`fix`/`refactor`/`docs`/`style`/`test`/`chore`).
3. Add the publication date and the released version.
4. Attach the `sh4dow-file-browser-X.Y.Z.tgz` build and publish the release.
```sh
gh release create vX.Y.Z --target release/X.Y.Z --title "sh4dow-file-browser X.Y.Z" `
  --notes-file notes.md sh4dow-file-browser-X.Y.Z.tgz
```
### 5. Publish to the registry
Take the tarball from the release, do not rebuild it:
```sh
gh release download vX.Y.Z --pattern "*.tgz"
```
npm, pnpm and bun publish to the same npm registry, so publish the tarball once (credentials in [Credentials](16-credentials.md)):
```sh
npm publish sh4dow-file-browser-X.Y.Z.tgz
```
Pre-release: `npm publish sh4dow-file-browser-X.Y.Z.tgz --tag next`.
### 6. Verify the published artifact
- `npm view sh4dow-file-browser version dist-tags` reports the released version and dist-tag.
- Install from the local plugin folder path (see [Distribution](15-distribution.md)) or from the published package with npm, pnpm and bun; reopen the panel with `<leader>s` and confirm the version in `package.json` matches the tag.
***
## Pre-release (no full QA)
If a build must go out before full QA:
- Branch `release/X.Y.Z-Alpha`, tag `vX.Y.Z-Alpha`, same build-and-release steps.
- Publish the release tarball with a non-default dist-tag: `npm publish sh4dow-file-browser-X.Y.Z-Alpha.tgz --tag next`.
- Mark the GitHub release as a pre-release in the notes.
- The next stable release must pass full QA.
***
## Notes
- The tag must match `package.json` `version`.
- **Never** create a bare local tag: tags come only from the GitHub Release (UI or `gh release create` targeting `release/X.Y.Z`).
- There is no signing keystore or store track; distribution is npm + folder install.
- Rollback: `npm unpublish sh4dow-file-browser@X.Y.Z` (within npm policy limits) or publish a patch, and mark the GitHub release as pre-release/older.
