# Versioning

> How to manage the package version of `sh4dow-file-browser` (SemVer, single npm package).

---

## Where the version lives

| Field | File | Example |
| ----- | ---- | ------- |
| `version` | `package.json` | `"1.0.0"` (SemVer) |
| resolved version | `package-lock.json` | synced by `npm install` |

```json
{
  "name": "sh4dow-file-browser",
  "version": "1.0.0",
  "license": "MIT"
}
```

There is no `versionCode` or build number: that concept does not apply to this plugin.

---

## Rules

1. **Single source of truth**: `package.json` `version` and the GitHub tag `vX.Y.Z` must match.
2. **No sibling services to sync**: unlike a web/api split, there is nothing else to align; only `package-lock.json` (keep it updated with `npm install --package-lock-only` or a normal `npm install`).
3. **Change the version only in `release/*` or `hotfix/*` branches**, never in a Feature branch.
4. `develop` is the default branch; `main` receives checkpoints from `develop`.
5. Tags (`vX.Y.Z`) are created only by the GitHub Release, from the UI or with `gh release create` targeting the release branch, never with a bare local `git tag`.
6. Bump with `npm version <patch|minor|major> --no-git-tag-version` inside the release branch so `package.json` and `package-lock.json` change together, then commit.

| Change | Version | Branch |
| ------ | ------- | ------ |
| Fix | `1.0.0` → `1.0.1` | `hotfix/1.0.1-...` |
| Feature | `1.0.1` → `1.1.0` | `release/1.1.0` |
| Breaking host API requirement | `1.1.0` → `2.0.0` | `release/2.0.0` |

---

## Verification

```sh
npm pkg get version
git diff package.json package-lock.json
```

- Both files report the same version.
- Tag `vX.Y.Z` (when created) equals the `version` field.

---

## Common errors

| Error | Solution |
| ----- | -------- |
| `package.json` and `package-lock.json` disagree | Run `npm install` in the release branch and commit the lockfile |
| Tag does not match `package.json` | Fix the `version` field before publishing; recreate the release |
| Version bumped on a Feature/Fix/Refactor branch | Revert the bump and move it to the release branch |
| Tag created locally | Delete it and recreate it as part of the GitHub Release (UI or CLI) |
