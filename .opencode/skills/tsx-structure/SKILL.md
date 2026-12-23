---
name: tsx-structure
description: Use when writing or remediating any TSX file in sh4dow-file-browser to keep components declarative, reactive and readable with typed props, control-flow components, stable keys and no logic inside JSX.
license: MIT
compatibility: opencode
---

# TSX Structure — .tsx remediation checklist

Self-contained checklist for JSX files. Do NOT change behavior, only structure. `.ts` formatting rules live in `ts-format` and still apply here.

## 1. File order

- Same as `ts-format`: imports -> types/interfaces -> constants -> public component -> private helpers. The entry `tui.tsx` keeps `export default Plugin.define(...)` at the bottom.
- Shared primitives (`TypeIcon`, row pieces) above the components that consume them.

## 2. Components

- One component = one `PascalCase` function with inline typed props (`props: { context: Plugin.Context; panel: PanelInput }`) and an explicit return type.
- Props are read-only: never assign to `props.*`; destructure only values that are not reactive, otherwise read `props.x` at use site.
- No business logic in the JSX body: compute with memos, effects and handlers before `return`.
- Render components receive data by props; no fs, no keymap registration, no logging inside them (see `plugin-architecture`).
- Keep the top-level layout of a component flat: header, status, content, footer as direct children of the root `box`.

## 3. JSX body

- Only real primitives: `box`, `text`, `scrollbox`, `image`, `code`, `textarea`, `markdown`.
- Control flow with components only: `<Show>` for conditionals, `<For>` for identity-keyed lists, `<Index>` for position-keyed homogeneous rows. Never `cond && <x/>` or `.map()`.
- Use `fallback` on `<Show>` instead of duplicating a condition in the negative branch.
- `keyed` on `<Show>` only when the whole block must remount per value (e.g. an editor per file).
- One expression per `{}`; no IIFEs if a memo or helper can hoist the computation. A small IIFE is acceptable only to share locals across sibling props.
- Wrap stray text in `<text>`; no template literals mixing logic inside JSX.
- Hoist object/array literals passed as props to constants or memos when their identity changes per render.
- Stable keys: rows keyed by `path` (or by index when the list is homogeneous and position-based).

## 4. Reactivity

- Read a signal once into a local when used several times in the same block (`const row = selected()`).
- Never call a signal inside a non-reactive scope expecting later updates.
- Effects declare dependencies explicitly with `on(...)`; cleanup goes in `onCleanup`.
- Refs store renderable instances in plain variables; no state that never re-renders.

## 5. Events

- Handlers are named functions (`const toggleFiles = () => ...`), inline arrows only for one-liners.
- Guard interaction state first (`if (editing()) return`), then act.
- Every click path has a keyboard equivalent (see `a11y`).

## 6. Styling

- Style props from `context.theme` tokens only; shared builders (`scrollProps`, `solidBg`) instead of repeated literals.
- Group layout props first (size, flex, direction), then spacing (`padding`, `gap`), then visual props (`fg`, `backgroundColor`).
- Boolean props as shorthand (`scrollX`, not `scrollX={true}`).

## 7. Naming

- Components `PascalCase`; handlers `verbNoun` (`toggleFiles`, `startEdit`); memos named for their value (`rows`, `hint`); booleans `is/has/can` (`filesOpen`, `canEdit`).

## 8. Comments

- English line by line, per `ts-format`.
- Comment a JSX block only when the layout or condition is not obvious; no restating of props.

## Verification

- `npx tsc --noEmit` and the repo lint command; `C:\Users\ramgi\.local\share\opencode\log\opencode.log` with a clean `stage=setup` and no reconciler errors.
- Manual TUI check of the touched component (keys and clicks).

## Out of scope

- `.ts` formatting and naming: see `ts-format`.
- Theme tokens and primitives: see `tui-theming`.
- Keyboard, focus and dialogs: see `a11y`.
- IO placement: see `plugin-architecture`.
