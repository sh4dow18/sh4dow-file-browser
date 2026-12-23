# Packages
> Dependencies live in `package.json` + `package-lock.json`, not in a version catalog. See `plugin-architecture`.
***
## Runtime model
There is no build step and no bundler. OpenCode loads `tui.tsx` and compiles it (plus the `src/`
modules it imports), and provides the host packages at runtime. Everything in `peerDependencies` must stay host-provided; see [AI Usage](20-ai.md)
for the skills that enforce the dependency boundary.
| Package | Range | Role |
| ------- | ----- | ---- |
| `@opencode/plugin` | `^2.6.7` | OpenCode plugin API (`Plugin.define`, `session.panel` slot, keymap, storage, theme) |
| `@opentui/core` | `^0.9.19` | OpenTUI runtime primitives |
| `@opentui/solid` | `^0.9.19` | SolidJS renderer for OpenTUI |
| `solid-js` | `^1.9.0` | UI reactivity |
The same four packages are repeated in `devDependencies` so `npm run typecheck`, `npm test` and
`npm run lint` work locally without OpenCode. Only Node built-ins (`node:fs`, `node:path`,
`node:os`, `node:child_process`) are imported besides these peers.
***
## Dev dependencies
| Package | Version | Role |
| ------- | ------- | ---- |
| `typescript` | `^5.9.3` | `tsc --noEmit` typecheck |
| `vitest` | `^5.1.2` | Unit tests in `test/` |
| `@biomejs/biome` | `^2.6.12` | Lint + format (`biome.json`) |
| `husky` | `^9.1.7` | `commit-msg` hook (`.husky/commit-msg`) |
| `@types/node` | `^26.6.12` | Node type definitions |
Node **24+** is required (README, CI).
***
## Scripts
| Script | Command | Notes |
| ------ | ------- | ----- |
| `typecheck` | `tsc --noEmit` | CI runs it |
| `test` | `vitest run` | CI runs it; 30 tests across `test/files.test.ts`, `test/lib.test.ts` and `test/strings.test.ts` |
| `lint` | `biome check .` | Local only; CI does not run it |
| `format` | `biome check --write .` | Applies Biome fixes |
| `prepare` | `husky` | Installs the commit-msg hook on `npm install` |
***
## Published files
`package.json` lists the shipped entries in `files`: `tui.tsx` and `src` (the layered runtime modules).
Tests and `.opencode/` are not part of the package. `test/` imports runtime modules under `src/`, so
keep new runtime modules under `src/` when they are imported by `tui.tsx`.
***
## Adding or updating a dependency
1. Prefer Node built-ins or the host peers above; a new runtime dependency would have to be provided
   by OpenCode, so treat it as a design change, not a package bump.
2. Dev-only tools go in `devDependencies` and keep `package-lock.json` committed.
3. Run `npm run typecheck`, `npm test` and `npm run lint` after any change.
4. Applies no Android/Gradle content: this repo has no Gradle catalog, SDK, or APK packaging.
