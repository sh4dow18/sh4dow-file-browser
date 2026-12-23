# Code Style

> TypeScript + SolidJS + OpenTUI conventions for sh4dow-file-browser.

---

## Base rules

- **Biome** as formatter and linter (`npm run lint`, `npm run format`): 2-space indent, line width 120, double quotes, semicolons `asNeeded`; covers `**/*.ts`, `**/*.tsx` and `**/*.json`.
- `tsconfig.json`: `strict`, `noEmit`, `jsx: preserve`, `jsxImportSource: "@opentui/solid"`, `moduleResolution: Bundler`. No build step: OpenCode compiles the TSX.
- Explicit types on props, parameters and return values; `any` forbidden (use `unknown` plus a narrowing guard). `const` by default, `let` only when reassigned, never `var`.
- Strict `===` / `!==`; small single-responsibility functions; descriptive names (`recentEntries`, not `rec`).
- No non-null `!` assertions on values that can be missing; guard and early-return instead.
- Code, comments, docs, branches, commits, PRs and issues in **English**. Visible UI text comes only from `strings.ts` (`en` default, `es` with the `t` key).
- Wrap risky IO (`node:fs`, `node:child_process`, host storage, async work) in `handleAsync` with an explicit `"Area.action"` name; log technical detail with `logError`; show a localized message from `strings.ts` (see `error-handling`).

---

## Component structure (see `tsx-structure`, `plugin-architecture`)

`tui.tsx` keeps: imports → types/interfaces → constants → public component → private helpers, with `export default Plugin.define(...)` at the bottom. Inside `SessionSidebar`, top to bottom: theme/syntax → signals → derived memos → handlers → effects → `return` JSX.

```tsx
type Row = TreeRow

function TypeIcon(props: { path: string; color: string }): JSX.Element {
  return (
    <text fg={props.color} wrapMode="none">
      {EXTS[extOf(props.path)]?.icon ?? FILE_ICON}
    </text>
  )
}
```

- Props are read-only; receive data by props and never call fs, keymap registration or logging inside render components.
- JSX uses only real OpenTUI primitives: `box`, `text`, `scrollbox`, `image`, `code`, `markdown`, `textarea`. A missing component throws at runtime and closes the panel.
- Control flow uses components: `<Show>` for conditionals, `<For>` for identity-keyed lists, `<Index>` for position-keyed rows; never `cond && <x />` or `.map()`.
- Handlers are named functions; guard interaction state first (`if (editing()) return`), then act.
- Read a signal once into a local when used several times; effects declare dependencies with `on(...)`; cleanup goes in `onCleanup`.
- Comments are English, line by line; delete dead code instead of commenting it out.

---

## Theming (see `tui-theming`)

- Use tokens from `context.theme`: `background.base`, `background.raised.base`, `background.raised.max`; `text.base`, `text.muted`, `text.action.primary.selected`; `syntax.*`, `markdown.link`; `feedback.success`, `feedback.error`.
- Literal colors are forbidden except a solid black background fallback when the theme background is `transparent` (see `syntax.ts`).
- Shared style helpers (`createSyntaxStyle`, `scrollProps`, `iconFor`) belong in the presentation helpers; don't duplicate style objects inside components.
- Pair `text.base` / `text.muted` with `background.base` / `background.raised.*`; selection uses `text.action.primary.selected`; success and error use `feedback.success` / `feedback.error` plus a text label.

---

## Keyboard and accessibility (see `a11y`)

- Every action is reachable from the panel keymap layer (priority 120, enabled while `panel.focused`) or the global layer (`<leader>s`, `mode: "global"`). Every click path has a keyboard equivalent.
- Focus state lives in the controller signal and is always visible on screen; the active row stays in the viewport.
- While a `textarea` edit is open it owns text keys; panel commands are disabled except save/cancel, and Escape restores the previous selection.
- Dialogs and confirm states capture keys through the panel layer; Escape closes and returns focus to the row that opened it.
- Never communicate by color alone: loading, saved, error, empty and editing states have a localized text label in addition to color.
- Async states (`"Saving…"`, `"Saved"`, `"Could not open the file"`) appear in one status line; wording comes from `strings.ts`.
- Keep the status line and focused row visible at narrow and short terminal sizes.

---

## Architecture (see `plugin-architecture`)

```text
UI components (tui.tsx) ──▶ state / controller (signals) ──▶ services (files.ts, node IO)
keymap layers (context.keymap.layer) ──▶ controller functions
presentation helpers (syntax.ts, filetypes.ts, strings.ts) ◀── theme and data values
```

- Render components (`SessionSidebar`, `TypeIcon`, preview blocks, dialogs): JSX only, data by props.
- State/view model: signals, module-level controller, caches, derived memos; no IO, no JSX.
- Services/IO: `files.ts` (`listEntries`, `loadPreview`, `readTextLimited`, `saveText`, `openPath`) and `lib.ts` pure helpers (`flattenTree`, `clipLines`, `readHead`, `parseGitignore`); no JSX, no theme lookups, no keymap.
- Keymap layer: commands delegate to controller/service functions; no fs calls inline.
- Presentation/theme: `syntax.ts`, `filetypes.ts`; theme values flow in as arguments or props.
- `logging.ts`: `Result<T>`, `logError`, `handleAsync`; `strings.ts`: all visible copy.
- Keep `tui.tsx` single-file unless splitting into modules meaningfully reduces coupling (barrels and co-location per `plugin-architecture`).
- Imports flow downward only: lower layers never import UI or keymap code.

Tests live in `test/*.test.ts` and use Vitest: pure helpers first, temp dirs (`mkdtempSync(join(tmpdir(), ...))`) for fs tests, no real user files, no host or network calls (see `vitest-unit-testing`).

---

## Checklist before committing

- [ ] `npm run format` applied; `npm run lint` clean, no new warnings
- [ ] `npm run typecheck` and `npm test` green
- [ ] Touched flow tested manually in the real OpenCode TUI (keys and clicks)
- [ ] English default and Spanish (`t`) text checked when copy changed
- [ ] Keyboard-only path works, focus visible, status text not color-only
- [ ] Colors and icons from `context.theme`; no new literals
- [ ] Only real OpenTUI primitives; no handle at runtime that closes the panel
- [ ] `opencode.log` clean (`stage=setup` without error, no reconciler/render errors)
