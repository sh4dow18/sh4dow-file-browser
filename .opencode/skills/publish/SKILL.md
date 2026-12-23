---
name: publish
description: "Use when publishing the tarball attached to an existing sh4dow-file-browser GitHub Release to the npm registry, installable with npm, pnpm and bun. Consumes the release build; it never creates branches, versions, tags or releases."
license: MIT
compatibility: opencode
---

# Publish — Single Responsibility: registry publication only

This skill covers ONLY taking the `.tgz` attached to a GitHub Release and publishing it to the npm registry, verified through npm, pnpm and bun. It does NOT create the release, branch, version or tag (see `release`).

Trigger phrases: "publicar", "subir a npm", "publish package", "publicar el release", "subir el build".

## Rules

- Preconditions: GitHub Release `vX.Y.Z` exists with its `.tgz` asset; `package.json` `version` equals the tag; registry credentials ready (see `16-credentials`).
- Take the artifact from the release, never rebuild it: `gh release download vX.Y.Z --pattern "*.tgz"`. If the asset is missing, stop and run `release` first.
- npm, pnpm and bun all publish to the SAME npm registry: publish the tarball ONCE (`npm publish sh4dow-file-browser-X.Y.Z.tgz`; `pnpm publish` / `bun publish` are equivalent with the same tarball) and verify consumption with the three managers. Publishing three times fails because the version already exists.
- Dist-tag: stable → `latest` (default); pre-release → `--tag next`.
- Confirm version, dist-tag and tarball with the user before publishing: a published version is effectively irreversible outside npm policy.
- Verify: `npm view sh4dow-file-browser version dist-tags`. Then smoke-install in a temp folder with `npm i sh4dow-file-browser`, `pnpm add sh4dow-file-browser` and `bun add sh4dow-file-browser`, and reopen the panel (`<leader>s`) to confirm it loads with `stage=setup` clean.
- Rollback: `npm unpublish sh4dow-file-browser@X.Y.Z` within npm policy limits, or publish a patch and mark the GitHub release as pre-release/older.

## Verification

- `npm view` shows `X.Y.Z` under the expected dist-tag; the three installs resolve the same version and the panel works.

## Out of scope

- Do NOT bump versions, create tags, branches or GitHub Releases. See `release`.
- Do NOT edit release notes or the changelog. See `release`.
- Do NOT define install/distribution details. See `15-distribution`.
