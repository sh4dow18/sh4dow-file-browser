# Getting Started
> How to clone, configure and run sh4dow-file-browser for the first time.
***
## Clone the repository
```bash
git clone https://github.com/sh4dow18/sh4dow-file-browser.git
cd sh4dow-file-browser
git checkout develop
```
To develop inside OpenCode, the checkout must live in the plugin folder the host scans:
```bash
git clone https://github.com/sh4dow18/sh4dow-file-browser.git ~/.config/opencode/plugins/sh4dow-file-browser
cd ~/.config/opencode/plugins/sh4dow-file-browser
```
On Windows the same folder is `C:\Users\<user>\.config\opencode\plugins\sh4dow-file-browser\`. If you cloned elsewhere, copy the folder there as described in the README.
***
## Install dependencies
```bash
npm install
```
This installs the dev tooling (TypeScript, Vitest, Biome, Husky) and runs the `prepare` script (`husky`), which wires the `.husky/commit-msg` hook.
The `peerDependencies` (`@opencode/plugin`, `@opentui/*`, `solid-js`) are installed locally for typecheck and tests, and supplied by the OpenCode host at runtime.
***
## Scripts
| Command | What it does |
| ------- | ------------ |
| `npm run typecheck` | `tsc --noEmit` over `*.ts`, `tui.tsx`, `src/**/*.ts(x)` and `test/**/*.ts` |
| `npm test` | `vitest run` |
| `npm run lint` | `biome check .` |
| `npm run format` | `biome check --write .` (applies formatting and safe fixes) |
There are no dev/prod flavors, no build step and no signing configuration in this project. OpenCode compiles the TSX itself and hot-reloads the plugin when a file is saved.
***
## Load the plugin in OpenCode
1. Start OpenCode with the repo checkout at `~/.config/opencode/plugins/sh4dow-file-browser/`.
2. Open the panel with `<leader>s` or the "Sh4dow File Browser: open" command.
3. Press `?` for the full keybinding help and `t` to switch between English and Spanish.
***
The panel mounts on the `session.panel` slot and auto-opens on `session.viewed` / `session.created`.
***
## Verify it works
1. `npm run typecheck`, `npm test` and `npm run lint` finish green.
2. Saving a file reloads the plugin; check the TUI log (`~/.local/share/opencode/log/opencode.log`, on Windows `C:\Users\<user>\.local\share\opencode\log\opencode.log`) for `stage=setup` without errors, or for a reconciler error.
3. The project tree lists the current session directory; preview a text and an image file; edit and save with `Ctrl + S`; toggle markdown preview with `m`; open a file externally.
4. Press `t` and confirm the visible text switches language and persists after reopening the panel.
