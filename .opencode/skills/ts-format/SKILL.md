---
name: ts-format
description: Use when writing or remediating any TypeScript file in sh4dow-file-browser to enforce file order, naming, explicit types, English code and line-by-line English comments. For JSX structure use tsx-structure.
license: MIT
compatibility: opencode
---

# TS Format — .ts remediation checklist

Self-contained checklist for `.ts` files (the common base also applies inside `.tsx`). Do NOT change business logic, contracts, ids, event behavior, validations or integrations. Goal: any dev can read and maintain it.
For JSX/component structure see `tsx-structure`; for layers `plugin-architecture`; for errors `error-handling`.

## 1. File order

- Top to bottom: imports -> types/interfaces -> constants -> public function -> private helpers. No framework directives except the documented `/** @jsxImportSource */` in the TSX entry.
- Imports ordered: runtime/host modules first (`solid-js`, `@opencode/plugin/tui`, `@opencode/plugin/tui/context`, `node:*`), then local modules, then relative imports. No unused imports.
- Section header comments `// ── ... ──` only for large blocks when they help navigation.
- No blank lines anywhere in the file: separate blocks with comments or `// ── ... ──` headers instead of empty lines.

## 2. Naming and declarations

- All English: identifiers, functions, types, classes and comments. Visible UI text only through centralized strings (English default, Spanish with the language key).
- Variables/functions `camelCase`, components/types/classes `PascalCase`, lists with `List` suffix (`entriesList`), empty arrays `[]` never `new Array()`, objects with `{}` literals.
- Descriptive names: `recentEntries` not `rec`, `handleScheduleData` not `handleData`.
- `const` by default; `let` only when reassigned; never `var`.
- Strict `===` / `!==`; never `==` / `!=` unless an implicit conversion is documented.
- Arrow functions for callbacks without their own `this`; `function` declarations when hoisting or `this` is needed.
- `async`/`await` over `.then()` chains when the whole flow can be awaited; a single `.then().catch()` is fine only when the handler must stay synchronous.
- Props and return types always explicit; `any` forbidden - use `unknown` plus a narrowing guard. Descriptive callback params (`entry => entry.name`, never `x => x`). No single-letter names except loop index `i`.
- Object literals and component props: one property per line when more than one. Conditionals/loops always with braces, never one-liners.
- No non-null `!` assertions on values that can be missing; guard and early-return instead.
- Dates with `Intl.DateTimeFormat`, numbers/sizes with `Intl.NumberFormat`, never manual concatenation.
- Classes in separate files, one class per file, when the project uses them.
- Do NOT introduce new libs, dependencies or patterns to meet style.

## 3. Comments (line by line)

- Every comment line is English: `//` in code, `/* */` for multi-line blocks, `/** */` only on exported API, `// ── ... ──` for large section headers.
- Comment line by line unless trivially evident, including inside functions: say WHY the block exists, not what the syntax already says.
- Do NOT comment parameter by parameter or variable by variable when a section header covers the group.
- Place the comment on the line above what it explains; a trailing comment only for a single value.
- No commented-out code: delete dead code after verifying nothing depends on it.
- Keep comments accurate: update or delete them when the code changes.

## 4. Extract and reuse

- Extract inline callbacks, complex anonymous functions and handlers to named functions.
- `map`/`filter`/`reduce` params must be descriptive (`schedule => schedule.id`).
- Extract a helper instead of duplicating a block.

## 5. Safety

- Never change business logic, function contracts, ids used elsewhere, validations or integrations. If a rename is strictly needed, update every reference.
- Delete unused code only after verifying no other part depends on it.

## 6. Project examples

- OK: `type Entry = { kind: "file" | "dir"; name: string; path: string; }`
- OK: `interface Controller { activePath(): string | undefined; toggle(path: string): void; }`
- OK: `new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" }).format(date)`
- WRONG: `any` in props; `catch (e) { console.log(e) }`; `== null`; one-line `if (!ok) return`; Spanish identifiers; a commented-out block; `x => x`; a `.then()` chain where `await` reads better.

## Verification

- `npx tsc --noEmit`, the repo lint (`npx biome check .`) and `npx vitest run` when tests exist; do not add tooling that was not requested.
- `grep` every comment for non-English text (Spanish accents or words); none allowed in any `.ts`/`.tsx` file.
- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: no parse or type errors after hot reload.

## Out of scope

- JSX and component structure: see `tsx-structure`.
- Layer placement and import direction: see `plugin-architecture`.
- Error helpers and messages: see `error-handling`.
- Theme tokens: see `tui-theming`.
- Test commands and fixtures: see `vitest-unit-testing`.
