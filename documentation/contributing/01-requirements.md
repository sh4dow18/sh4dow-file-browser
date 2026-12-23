# Requirements
> Tools, versions and configurations needed to work on sh4dow-file-browser.
***
## Required tools
| Tool | Minimum version | Purpose |
| ---- | --------------- | ------- |
| Node.js | 24 | Runs the tooling, tests and CI (`node-version: 24` in `.github/workflows/ci.yml`) |
| npm | bundled with Node 24 | Dependency install and scripts (`npm ci` in CI) |
| Git | Latest version | Version control |
| Nerd Font | Any Nerd Font | Tree and file icons in the TUI; recommended: `AnnotationM Nerd Font Mono`. Without one the icons render as boxes or question marks |
Runtime dependencies (`@opencode/plugin`, `@opentui/core`, `@opentui/solid`, `solid-js`) are `peerDependencies`: the OpenCode host provides them when the plugin loads, and `npm install` puts them in `node_modules` for local typecheck and tests.
***
## Required test environments
There are no device-specific profiles. The plugin runs inside the OpenCode TUI, so verify the real panel in these profiles:
| Profile | Setup | Used for |
| ------- | ----- | -------- |
| OpenCode TUI, default theme | Plugin folder loaded by the host; panel opened with `<leader>s` or the command | All flows: tree, preview, edit, keymap, dialogs, auto-open |
| Transparent background | Host theme whose background is `transparent` | Panel background fallback and contrast |
| Narrow / short terminal | Resize the terminal until the panel is short and narrow | Status line visibility, focus visibility, clipping |
Visible UI text is English by default; press `t` to check Spanish.
***
## Recommended tools
| Tool | Purpose |
| ---- | ------- |
| **OpenCode** | Host runtime and TUI; AI agent with the repo skills in `.opencode/skills/` |
| GitKraken / GitHub Desktop | Optional graphical Git client |
***
## Repository permissions
| Role | Permissions |
| ---- | ----------- |
| **Developer** | Clone, push, create PRs, approve PRs, issues, branch management |
| **Administrator** | Everything above + settings, branch protection, collaborators |
***
## Git configuration
```bash
git --version
git config user.name "Your Name"
git config user.email "your.email@example.com"
```
***
## Environment verification
- [ ] Node.js 24+ installed (`node -v`)
- [ ] npm available (`npm -v`)
- [ ] Git installed and configured with your identity
- [ ] A Nerd Font installed and selected in the terminal (recommended: `AnnotationM Nerd Font Mono`); without it tree and file icons render incorrectly
- [ ] Access to the `sh4dow18/sh4dow-file-browser` repo on GitHub
- [ ] `npm install` succeeds and installs the Husky `commit-msg` hook
- [ ] Plugin checkout available at `~/.config/opencode/plugins/sh4dow-file-browser/` (see [Getting Started](02-getting-started.md))
- [ ] `npm run typecheck` and `npm test` pass
- [ ] OpenCode TUI loads the plugin; `opencode.log` shows no setup or reconciler errors
