# Credentials

> Accounts, tokens and secrets needed for this project. Replaces certificates/keystore: there is no signing artifact, only npm and GitHub access.

---

## What is required

| Service | Credential | Used for | Where it lives |
| ------- | ---------- | -------- | -------------- |
| npm | npm account with publish rights to `sh4dow-file-browser` | `npm publish` (with 2FA prompt or granular token with 2FA bypass) | Local npm config / interactive login; never in the repo |
| GitHub | Access to `sh4dow18/sh4dow-file-browser` (SSH key or `gh auth`/PAT with repo scope) | Push branches, open PRs, manage releases | Local machine credential store |
| GitHub Actions | Automatic `GITHUB_TOKEN` | `.github/workflows/ci.yml` (checkout, `npm ci`, typecheck, tests) | Provided by GitHub per run |

No custom repository secrets are configured or needed for current CI. No keystore, signing certificate or store credentials exist for this project.

---

## npm usage

```sh
npm login          # or use a granular access token configured locally
npm whoami         # confirm the account
npm publish        # release branch only, see 11-releases.md
```

- Enable 2FA on the npm account; use a granular token scoped to `sh4dow-file-browser` with publish permission if an automation token is needed.
- Never write a token into `.npmrc` inside this repo, `package.json`, docs or shell history committed to git.
- Do not add `--otp` codes or tokens to scripts.

---

## Repository hygiene

- No `.env*` files exist or should be added; the plugin reads no environment secrets.
- `.gitignore` currently covers `node_modules/` and `coverage/`; keep any local credential files (`.npmrc`, `.env*`) untracked.
- Logging (`logging.ts`) writes only timestamp, level, plugin action name and a capped error detail; never log file contents, tokens or secrets.
- Error details are collapsed to one line and truncated to 300 characters before logging.
- Never commit the TUI log or paste tokens into issues/PRs; redact paths and tokens from pasted log lines.

---

## If a token leaks

1. Revoke/rotate the token at the provider (npm token page or GitHub settings) first.
2. Remove the value from the repository (new commit; purge history only with explicit owner approval).
3. `npm whoami` / `git fetch` to confirm the rotated credential works.

---

## Common errors

| Error | Solution |
| ----- | -------- |
| `EOTP` on `npm publish` | Provide the current 2FA code interactively or use a token with 2FA bypass |
| `E403` on `npm publish` | The account/token lacks publish rights or the package is not under its scope; check `npm whoami` and package ownership |
| `403` on `git push` | Refresh GitHub auth (`gh auth login` or SSH key) and confirm repo access |
| Token pasted in a PR/issue | Revoke immediately, then edit/redact the comment |
