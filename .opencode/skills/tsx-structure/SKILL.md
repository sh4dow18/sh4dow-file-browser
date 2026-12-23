---
name: tsx-structure
description: Use when writing or remediating any TSX file in sh4dow-file-browser to keep components declarative, ordered, commented and readable with typed props, extracted handlers, control-flow components and stable keys.
license: MIT
compatibility: opencode
---

# TSX Structure — .tsx remediation checklist

Self-contained checklist for JSX files. Do NOT change behavior, only structure and readability. The `.ts` rules from `ts-format` still apply.

## 1. Component order and sections

- File order: imports -> types -> constants -> public component -> private helpers; the entry `tui.tsx` keeps `export default Plugin.define(...)` at the bottom.
- Inside a component, top to bottom: props/context aliases, theme/syntax, signals (state), derived memos, actions/handlers (public then private), effects, `return` JSX.
- Group with section header comments when the component is large (`// ── State ──`, `// ── Commands ──`); headers do NOT replace per-line comments.
- Do NOT comment prop by prop.

## 2. Naming

- Components `PascalCase`; functions/handlers `camelCase` (`toggleFiles`, `startEdit`); booleans `is/has/can` (`filesOpen`, `canEdit`); memos named for their value (`rows`, `hint`); lists with `List` suffix.
- Refs end with `Ref`: `listScrollRef`, `editorRef`.
- Lambda params descriptive: `server => server.name`, never `s`.

## 3. Components and props

- One component per function with inline typed props (`props: { context: Plugin.Context; panel: PanelInput }`) and an explicit return type.
- Props are read-only: never assign to `props.*`; destructure only non-reactive values, otherwise read `props.x` at the use site.
- No business logic in the JSX body: compute with memos, effects and handlers before `return`.
- Render components receive data by props; no fs, keymap registration or logging inside them (see `plugin-architecture`).
- Shared primitives (`TypeIcon`, row pieces) live above their consumers.

## 4. JSX body

- Only real primitives: `box`, `text`, `scrollbox`, `image`, `code`, `textarea`, `markdown`.
- Control flow with components only: `<Show>` for conditionals, `<For>` identity-keyed lists, `<Index>` position-keyed rows; never `cond && <x/>` or `.map()`.
- Use `<Show fallback>` instead of duplicating the negated condition.
- `keyed` only when the whole block must remount per value (for example an editor per file).
- One expression per `{}`; no IIFEs when a memo or helper can hoist the computation - a small IIFE is allowed only to share locals across sibling props.
- Component invocations: one prop per line, never a one-liner; primitive tags may stay on one line when short.
- Hoist object/array literals passed as props (dialog options as variables; N dialogs = N variables unless provably shared).
- Wrap stray text in `<text>`; no template literals mixing logic inside JSX.
- JSX comments inside markup: `{/* Comment */}`; `//` only inside TS code expressions. No `<!-- -->`.

## 5. Events

- Named handlers, no inline logic: extract `onMouseUp={() => { if (editing()) return; ... }}` into a function.
- Guard interaction state first (`if (editing()) return`), then act.
- Every click path has a keyboard equivalent (see `a11y`).

## 6. Reactivity

- Read a signal once into a local when used several times in the same block.
- Never call a signal inside a non-reactive scope expecting later updates.
- Effects declare dependencies explicitly with `on(...)`; cleanup goes in `onCleanup`.
- Refs store renderable instances in plain variables; no state that never re-renders.

## 7. Styling

- Style props from `context.theme` tokens only; shared builders (`scrollProps`, `solidBg`) instead of repeated literals.
- Layout props first (size, flex, direction), then spacing (`padding`, `gap`), then visual (`fg`, `backgroundColor`).
- Boolean props as shorthand (`scrollX`, not `scrollX={true}`).

## 8. Comments

- English line by line, per `ts-format`, including inside handlers and JSX blocks that are not obvious.
- No blank lines in JSX either: separate blocks with `{/* Comment */}` or section comments instead of empty lines.

## 9. Cleanup and verify

- Delete unused code; no commented-out blocks.
- `npx tsc --noEmit`, the repo lint, `C:\Users\ramgi\.local\share\opencode\log\opencode.log` clean and a manual TUI test of the touched flow.

## Out of scope

- `.ts` formatting and naming: see `ts-format`.
- Theme tokens and primitives: see `tui-theming`.
- Keyboard, focus and dialogs: see `a11y`.
- IO placement: see `plugin-architecture`.
