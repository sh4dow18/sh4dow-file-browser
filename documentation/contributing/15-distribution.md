# Distribution

> How the plugin reaches users: npm package, OpenCode marketplace status, and local plugin folder install. Replaces deployments (no servers, no store tracks).

---

## npm package

| Field | Value |
| ----- | ----- |
| Package name | `sh4dow-file-browser` |
| Version | `1.0.0` |
| License | MIT (`LICENSE`) |
| Entry | `"main": "tui.tsx"` |
| Published files | `tui.tsx`, `lib.ts`, `files.ts`, `logging.ts`, `syntax.ts`, `filetypes.ts`, `strings.ts` (plus `package.json`, `README.md`, `LICENSE`) |
| Peer dependencies | `@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js` (host-provided, not bundled) |
| Repository | `https://github.com/sh4dow18/sh4dow-file-browser.git` |

Publish from a release branch (see [Releases](11-releases.md)):

```sh
npm pack --dry-run   # verify the file allowlist
npm publish
```

No TypeScript build runs; consumers load the `.tsx`/`.ts` sources directly via the OpenCode host. Pre-release builds use `npm publish --tag next`.

---

## OpenCode marketplace

There is **no marketplace manifest or listing config in this repository**. Do not document or expect marketplace submission before such a manifest exists; the supported distribution paths today are the npm package above and the local plugin folder below.

---

## Local plugin folder install

1. Copy this folder to `~/.config/opencode/plugins/sh4dow-file-browser/` (do not copy `node_modules/`, `test/`, `.git/`).
2. OpenCode loads `tui.tsx` and provides the runtime dependencies (`@opencode/plugin`, `@opentui/*`, `solid-js`).
3. Open the panel with `<leader>s` or the palette command "Sh4dow File Browser: open" (a session must be open).
4. Saving any source file hot-reloads the plugin inside the TUI.

---

## Verification

- `npm pack --dry-run` lists only the allowlisted files and `package.json`/`README.md`/`LICENSE`; no `node_modules`, tests or local docs.
- Fresh folder copy loads with `stage=setup` clean in `C:\Users\ramgi\.local\share\opencode\log\opencode.log` and no reconciler errors.
- Manual TUI check: panel opens with `<leader>s`, tree, preview, edit and save work.

---

## Notes

- CI (`.github/workflows/ci.yml`) runs install, typecheck and tests only; it does not publish.
- The plugin must not ship host packages; keep them in `peerDependencies`, not `dependencies`.
- `README.md` install section is the user-facing copy; keep it in sync with this file.
