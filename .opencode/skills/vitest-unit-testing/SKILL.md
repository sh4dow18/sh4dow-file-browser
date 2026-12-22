---
name: vitest-unit-testing
description: Use when writing or changing Vitest tests in sh4dow-file-browser for fs services, filtering/pagination helpers, controller logic, and Solid components with typed fixtures and mocked node:fs.
license: MIT
compatibility: opencode
---

# Vitest Unit Testing — logic and component tests

This skill covers ONLY unit/component tests with `vitest`. It does NOT cover manual TUI QA (see `apply-qa`) or build/deploy.

## Checklist

- [ ] Base config: `vitest.config.ts` at repo root; test files co-located with the module or under `__tests__/` as `*.test.ts` / `*.test.tsx`. If Vitest is not configured yet, add it as a dev dependency with a minimal Node config before writing tests.
- [ ] Pure logic first: `parseQuery`, `filterEntries`, list param validation/caps, `sortEntries`, `iconFor`, `createSyntaxStyle`, path helpers (`node:path`). Mock `node:fs` with `vi.mock("node:fs", ...)` (and `node:fs/promises` if used); never access real user files.
- [ ] Filesystem tests use real temp dirs: `mkdtempSync(join(tmpdir(), "sh4dow-"))` in `beforeEach`, `rmSync(dir, { recursive: true, force: true })` in `afterEach`; exercise walk/read/save against those temp files.
- [ ] Controller/state tests: reset module-level controller signals between tests; debounce and async flows use `vi.useFakeTimers()` + `vi.advanceTimersByTimeAsync`; cover the stale `requestId` case (old result ignored).
- [ ] Debounce/loading: fake timers prove a single filter/read after the debounce window and that loading state clears on error too.
- [ ] Component tests (only when testing Solid components): `@solidjs/testing-library`; pass a typed theme fixture matching `context.theme`; assert by visible Spanish text, never by color literal. Mock `@opencode/plugin/tui/context` and `node:fs` so no host or disk is needed.
- [ ] Typed fixtures: in `__fixtures__/` or inline typed (`mockEntry: Entry`, `themeFixture: Theme`), never `any`. Host context stub only includes the members under test (`theme`, `ui`, `keymap`, `data`, `storage`).
- [ ] Coverage by domain: fs services, filter/list helpers, keymap-to-controller actions, error mapping. Target ~80% on those domains; run `npx vitest run --coverage`.
- [ ] Canonical command: `npx vitest run`; `npx vitest` watch is local only.

## Order per file

- Imports (`vitest` -> node -> module under test) -> `vi.mock` calls at top -> `describe` per function -> `it` happy path + edge + error.

## Naming

- Files `*.test.ts` (logic) / `*.test.tsx` (components). `describe` = module name (`filterEntries`), `it` = behavior (`ignores stale search results`).

## Verification

- `npx vitest run` 0 failures; `npx vitest run --coverage` meets the domain target or documents the gap.
- `grep` tests: no real path outside `tmpdir()`, no host or network calls.
- Typecheck stays clean if the repo defines one; do not add tooling that was not requested.

## Out of scope

- Manual TUI verification: see `apply-qa`.
- Layer placement: see `plugin-architecture`.
- Formatting rules: see `ts-format`.
