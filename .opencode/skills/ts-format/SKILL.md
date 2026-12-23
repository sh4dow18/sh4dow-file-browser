---
name: ts-format
description: Use when writing or remediating any TypeScript or TSX file in sh4dow-file-browser to enforce file order, naming, explicit types, English code and line-by-line English comments with localized UI text.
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

- All code and comments in English; visible UI text through centralized strings (English default, Spanish with the language key).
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

## 4. Comments (line by line)

- Every comment line in every `.ts`/`.tsx` file is English: inline `//`, block `/* */`, JSDoc `/** */` and section headers alike. No Spanish comments.
- No commented-out code: delete dead code instead of keeping it commented.
- Comment the reason, not the obvious action; one short line when possible.
- Place the comment on the line above what it explains; a trailing comment is only for a single value.
- `/* */` for multi-line explanations; `/** */` only on exported API.
- Keep existing comments accurate: update or delete them when the code changes.

## Verification

- Run `npx tsc --noEmit` when the repo has a TypeScript config; otherwise confirm the TSX loads without parse/type errors in `C:\Users\ramgi\.local\share\opencode\log\opencode.log`. Run the repo's lint command if one exists; do not add tooling that was not requested.
- `grep` every comment for non-English text (Spanish accents or words); none allowed in any `.ts`/`.tsx` file.
- Manual TUI check that visible text is unchanged in both languages.

## Out of scope

- Layer placement and import direction: see `plugin-architecture`.
- JSX component structure: see `tsx-structure`.
- Error helpers and messages: see `error-handling`.
- User-visible copy details: see `error-handling`.
- Test commands and fixtures: see `vitest-unit-testing`.
