---
name: release
description: "Use when cutting a sh4dow-file-browser release: develop-to-main checkpoint, QA, release/X.Y.Z branch, version freeze, npm build tarball and the GitHub Release with that artifact attached. It never publishes the package."
license: MIT
compatibility: opencode
---
# Release — Single Responsibility: release preparation and GitHub Release only
This skill covers ONLY the release up to a GitHub Release with its build artifact attached: checkpoint, QA, release branch, version freeze, `npm pack` and `gh release create`. It does NOT publish to any registry (see `publish`).
Trigger phrases: "hacer el release", "cortar release", "preparar versión", "crear el release en GitHub", "generar el build", "nueva versión".
## Rules
- Preconditions: clean tree, `develop` synced with origin, CI green. Never bump the version on a Feature branch (see `10-versioning`).
- Version: use the user-given one; otherwise infer it from the range (only fixes → patch `Z+1`; features → minor `Y+1`, `Z=0`). Never assign major automatically: stop and ask. Base of the range: last tag by date (`git tag --sort=-creatordate`); with no tags, ask for the start point. Announce the chosen version; the user can correct it.
- Checkpoint: PR `develop → main` (2 approvals per `git-flow`), then QA on `main`: `npm run typecheck`, `npm test`, `npm run lint`, plus the real TUI checklist of the `qa` skill and a clean `stage=setup` in `opencode.log`.
- Branch: `release/X.Y.Z` from `main`, pushed. On it: `npm version X.Y.Z --no-git-tag-version` (updates `package.json` and `package-lock.json` together), commit `#<issue> chore(config): release X.Y.Z`.
- Build: `npm pack` at the release branch root → `sh4dow-file-browser-X.Y.Z.tgz`. Confirm the contents with `npm pack --dry-run` first (`package.json`, `README`, `LICENSE`, the `tui.tsx` entry and the `src/` tree listed in `files`). This single tarball is what `publish` uploads; never rebuild it there.
- GitHub Release: tag `vX.Y.Z` targeting `release/X.Y.Z`, title `sh4dow-file-browser X.Y.Z`, notes grouped by category (`feat`/`fix`/`refactor`/`docs`/`style`/`test`/`chore`) from the previous tag, plus publication date and the released version; attach the `.tgz`. Allowed from the GitHub UI or the CLI (`gh release create vX.Y.Z --target release/X.Y.Z --title "..." --notes-file <notes.md> sh4dow-file-browser-X.Y.Z.tgz`). Show the draft and get explicit OK before creating it.
- Tag hygiene: the tag must equal `package.json` `version`; it is created by the GitHub Release (UI or CLI), never with a bare local `git tag`.
## Verification
- `git branch --show-current` = `release/X.Y.Z`; `npm pkg get version` = `X.Y.Z`; `git diff package.json package-lock.json` consistent.
- `gh release view vX.Y.Z` shows the tag, the `release/X.Y.Z` target and the `.tgz` asset.
## Out of scope
- Do NOT publish to npm, pnpm or bun. See `publish`.
- Do NOT redefine the SemVer table. See `10-versioning`.
- Do NOT decide branch or commit naming. See `git-flow`.
