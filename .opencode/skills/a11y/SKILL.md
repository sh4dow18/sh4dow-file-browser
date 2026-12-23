---
name: a11y
description: Use when building or changing any panel UI in sh4dow-file-browser to keep it keyboard-operable with visible ordered focus, contrast tokens, and async state announced in a localized status line.
license: MIT
compatibility: opencode
---

# A11y — accessibility only

This skill covers ONLY accessibility of the TUI panel. It does NOT cover copy, theming, or file logic.

## Rules

1. Keyboard: every action is reachable from the panel keymap layer (`context.keymap.layer`, priority 120, active while `panel.focused`) or the global layer (`<leader>s`, `mode: "global"`). No action may exist only as a click.
2. Focus: the active row/selection is always visible in the viewport and follows a predictable order (up/down moves, Enter opens, Escape cancels/closes). Focus state lives in the controller signal, never hidden.
3. Editing: while a `textarea` edit is open it owns text keys; panel keymap commands are disabled except save/cancel, and Escape restores the previous selection.
4. Dialog/confirm states (e.g. overwrite): keys stay captured by the panel layer, Escape closes, cancel returns focus to the row that opened it.
5. Contrast: use `context.theme` tokens only (`text.base`, `text.muted`, `text.action.primary.selected`, `background.base`, `background.raised.base`, `background.raised.max`, `feedback.success`, `feedback.error`). Never hardcode colors.
6. Never communicate by color alone: every state (loading, saved, error, empty, editing) has a text label rendered with `text` in addition to color. Accepted exception: the MCP footer dot (`●` green connected / red error) is a compact indicator next to the server name.
7. Async: loading and results are announced in one status line (`text`) with localized wording from `strings.ts` (English default, Spanish with the language key: `"Saving…"`, `"Saved"`, `"Could not open the file"`), not by a transient color change.
8. Layout: keep the status line and the focused row visible at narrow and short terminal sizes; nothing essential may be clipped. Only use renderable components: `box`, `text`, `scrollbox`, `image`, `code`, `markdown`, `textarea`.

## Checklist

- [ ] Walk the panel with keyboard only: open, navigate, expand, preview, edit, save, close.
- [ ] Each click path has an equivalent keymap command.
- [ ] After every move, focus/selection is visible on screen.
- [ ] Success and error states show localized text, not only color.
- [ ] Text input does not trigger navigation or shortcut commands.

## Verification

- Manual keyboard-only pass in the real OpenCode TUI (panel, keys, clicks).
- `C:\Users\ramgi\.local\share\opencode\log\opencode.log`: setup clean, no reconciler or render errors.
- Check the active theme plus the transparent background case where the host offers it.

## Out of scope

- Error copy and logging: see `error-handling`.
- Color tokens and primitives: see `tui-theming`.
- Search/filter behavior: see `search-filter-pattern`.
