---
name: search-filter-pattern
description: Use when adding search or filtering to the sh4dow-file-browser panel with debounce, stale-search cancellation, Spanish loading and empty states, and logic kept outside the view.
license: MIT
compatibility: opencode
---

# Search Filter Pattern — panel search/filter only

This skill covers ONLY searching and filtering the file listing in the panel (query, debounce, loading/empty states, selection). It does NOT cover the fs service, keymap registration, or styling.

## Checklist

- [ ] Structure: the panel component stays thin and composes the filter input, the results list (`scrollbox` rows) and the empty state. Logic lives in a separate hook/controller or pure helpers (`useFileSearch`, `filterEntries`, `matchesFilter`), never inline `if (loading)` blocks in JSX. State derives from the hook/memo.
- [ ] Debounce ~300ms: input -> `useDebounce(query, 300)` (or a timer cleared with `onCleanup`); never call `fs.readdir` or re-filter per keystroke.
- [ ] Cancel stale search: keep a `requestId`/version counter incremented on every query or directory change; a pending result applies only when its id still matches. Clear timers and in-flight work in `onCleanup`.
- [ ] State: query, active filter, and selected index live in local panel signals/controller (TUI has no URL). Persist only what is worth restoring via `context.storage.memory(key, initial)` and reset explicitly when the directory changes.
- [ ] Loading state: show localized text (`"Searching…"` / `"Loading…"`, or their Spanish catalog entries) in the panel or status line; never a blank panel.
- [ ] Empty states localized: zero matches -> `"No files matching '<q>'"` plus a hint/action to clear; empty directory -> `"Empty folder"`. Focus stays on the filter input.
- [ ] Listing: grid becomes a list of files in `scrollbox` with icon, name, and meta; filtered items derive from a memo. Page large directories with the list contract in `pagination-filtering`.
- [ ] Selection resets to the first result when the query changes; clearing the query restores the full current listing.

## Order per file

- Hook/controller: query signal -> debounce -> `requestId` guard -> async enumerate/filter -> `{ items, total, query, isLoading, isEmpty, error }`.
- Pure helpers: `parseQuery`, `matchesFilter(entry, query)`, `filterEntries(entries, query)` — synchronous and testable.

## Naming

- Hooks `useFileSearch`, `useDebounce`; helpers `filterEntries`, `matchesFilter`; props `query`, `items`, `onQueryChange`, `selectedIndex`, `onSelect`.

## Verification

- Type quickly -> the filter runs once after the debounce (cover with fake timers, see `vitest-unit-testing`); changing directory ignores the previous pending result.
- Manual TUI test: filter, clear, empty folder, unreadable folder; status line honest, log at `C:\Users\ramgi\.local\share\opencode\log\opencode.log` clean.

## Out of scope

- fs service and layer placement: see `plugin-architecture`.
- Row visuals and colors: see `tui-theming`.
- Error messages and logging: see `error-handling`.
