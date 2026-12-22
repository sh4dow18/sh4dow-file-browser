---
name: ts-format
description: Use when writing or remediating any TypeScript or TSX file in sh4dow-file-browser to enforce file order, naming, explicit types, and English code with Spanish UI text.
license: MIT
compatibility: opencode
---

# TS Format — .ts/.tsx remediation checklist

Self-contained checklist. Do NOT change business logic, only apply standards. Goal: any dev can read and maintain it.

## 1. File order

- Top to bottom: imports -> types/interfaces -> constants -> public component/function -> private helpers. No framework directives.
- Imports ordered: runtime/host modules first (`solid-js`, `@opencode/plugin/tui`, `@opencode/plugin/tui/context`, `node:fs`, `node:path`, `node:child_process`), then local modules, then relative imports. No unused imports.
- Section header comments `// ── ... ──` only for large blocks when they help navigation.

## 2. Naming and declarations

- All code and comments in English; visible UI text in Spanish via centralized strings (message map or shared constants).
- Identifiers/functions `camelCase` (`recentEntries`, `previewLines`), components/types `PascalCase` (`TypeIcon`, `Row`), lists with `List` suffix (`entriesList`), empty `[]` never `new Array()`.
- Props and return types always explicit; `any` forbidden — use `unknown` plus a narrowing guard. Descriptive callback params (`entry => entry.name`, never `x => x`). No single-letter names except loop index `i`.
- Object literals: one property per line when more than one property. Conditionals/loops always with braces, never one-liners. Strict `===` / `!==`. `const` by default; `let` only when reassigned.
- Dates with `Intl.DateTimeFormat`, numbers/sizes with `Intl.NumberFormat`, never manual concatenation.
- No non-null `!` assertions on values that can be missing; guard and early-return instead.

## 3. Project examples

- OK: `type Entry = { kind: "file" | "dir"; name: string; path: string; };`
- OK: `interface Controller { activePath(): string | undefined; toggle(path: string): void; }`
- OK: `new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" }).format(date)`
- WRONG: `any` in props; `catch (e) { console.log(e) }`; `== null`; one-line `if (!ok) return`; Spanish identifiers.

## Verification

- Run `npx tsc --noEmit` when the repo has a TypeScript config; otherwise confirm the TSX loads without parse/type errors in `C:\Users\ramgi\.local\share\opencode\log\opencode.log`. Run the repo's lint command if one exists; do not add tooling that was not requested.
- Manual TUI check that visible text stayed Spanish.

## Out of scope

- Layer placement and import direction: see `plugin-architecture`.
- Error helpers and messages: see `error-handling`.
- User-visible copy details: see `error-handling`.
- Test commands and fixtures: see `vitest-unit-testing`.
