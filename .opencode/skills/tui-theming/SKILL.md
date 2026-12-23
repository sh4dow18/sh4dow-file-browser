---
name: tui-theming
description: Use when styling any component in sh4dow-file-browser with context.theme tokens and shared primitives instead of loose color literals.
license: MIT
compatibility: opencode
---
# TUI Theming — styling only
This skill covers ONLY visual styling of the TUI panel. It does NOT cover component choice, copy, or structure.
## Decision order
1. Token from `context.theme`: `background.base`, `background.raised.base`, `background.raised.max`; `text.base`, `text.muted`, `text.action.primary.selected`; `syntax.*`, `markdown.link`; `feedback.success`, `feedback.error`. Pass token values as style props on real primitives (`box`, `text`, `scrollbox`, `image`, `code`, `textarea`).
2. No token exists: is it a brand/state role? Reuse the nearest semantic token; if a derived shade is needed, compute it from an existing token in a helper instead of a literal.
3. Literal colors are forbidden except a solid black background fallback when `context.theme` background is `transparent`. That is the only allowed exception.
4. Centralize style builders and reuse them: `createSyntaxStyle(theme, owner)`, `iconFor(row, open, theme)`, row/preview style helpers. No duplicated style objects inside components.
5. Shared primitives: row, icon, badge, status line, preview block, and confirm dialog live as shared components/helpers that receive data and theme values; new views consume them instead of hand-rolling styled copies.
6. Contrast: pair `text.base`/`text.muted` with `background.base`/`background.raised.*`; selection uses `text.action.primary.selected`; success/error use `feedback.success`/`feedback.error` plus a text label (see `a11y`).
7. Check the transparent-theme path: panel background and raised areas remain legible over the host terminal.
## Naming
- Helpers named by role: `rowStyle(theme, active)`, `statusColor(theme, kind)`, `iconColor(theme, row)`; props carry semantic names (`color: theme.text.muted`).
## Examples
- OK: status error `text` uses `theme.feedback.error`; selected row uses `theme.text.action.primary.selected`; panel uses `theme.background.base` with black fallback only when `transparent`.
- OK: preview code highlighting built from `syntax.*` via `createSyntaxStyle(theme, owner)`.
- WRONG: `#ff0000` for errors -> `feedback.error`.
- WRONG: a second row component copying styles instead of reusing the shared row helper.
## Verification
- `grep` color literals in `src/`: only the documented black fallback (`PANE_BG` in `src/ui/theme.ts`) for transparent backgrounds may remain; any other literal needs a review justification.
- Manual TUI test in the available themes: panel, selection, preview, syntax, success/error status stay legible.
- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: no setup or render errors after the change.
## Out of scope
- Layer placement and shared component ownership: see `plugin-architecture`.
- Error copy and logging: see `error-handling`.
- Focus and keyboard behavior: see `a11y`.
