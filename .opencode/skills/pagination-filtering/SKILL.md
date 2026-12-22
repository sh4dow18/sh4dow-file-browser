---
name: pagination-filtering
description: Use when listing directories or collections in sh4dow-file-browser with validated page/size/sort/search params, defaults and caps, whitelisted sort, and totalCount from fs.readdir plus slice.
license: MIT
compatibility: opencode
---

# Pagination Filtering — list contract only

This skill covers ONLY the paginated/filtered listing contract for directory entries (and stored lists) in the plugin. It does NOT cover row rendering, fs service helpers, or the base error format.

## Rules

- Standard signature for every paginated list: `page = 0`, `size = 20`, `sort = "name,asc"`, `search?` (optional). No `limit/offset/q` forms.
- Defaults and cap: `page = 0`, `size = 20`, `max-size = 100`. `size <= 0`, `page < 0`, non-integer, or malformed values -> validation error without reading the filesystem. `size > 100` -> cap to `100` (or validation error per the caller contract; be consistent and tested).
- `sort` whitelist: `field,direction` over known fields (`name`, `size`, `mtime`); direction only `asc | desc`. Unknown field or direction -> validation error, never guess or interpolate raw input.
- `search` trims and filters entries case-insensitively with Unicode-aware comparison. Never load every page and filter in the view after fetching all pages.
- Directory listing: `fs.readdir(dir, { withFileTypes: true })` -> map to entries -> compute `totalCount` (full count before slicing; filtered count when `search` is active, documented and consistent) -> sort -> `slice(page * size, page * size + size)`. Return `{ items, page, size, totalCount }`.
- Large directories: avoid a recursive walk in the render path; use async `fs` so the panel stays responsive and report loading in the status line. For `size`/`mtime` sort, stat only what the sort needs (bounded or cached per directory), not every entry on every keystroke.
- UI: render only the returned page; navigation controls disabled at both ends. Reset `page` to 0 when `search`/`sort` changes; an out-of-range `page` clamps to the last valid page and still returns `totalCount`.

## Ordering

- Filter state (`page/size/sort/search`) -> local validation -> listing service (`readdir` + sort + slice) -> map to the page result -> render with `totalCount`.
- Validation failures return a structured typed error and never call fs; fs failures go through `handleAsync` (see `error-handling`).

## Naming

- Params exactly `page/size/sort/search`. Functions `parseListParams(raw)`, `listEntries(params)`, `sortEntries(entries, sort)`. Result fields `items`, `page`, `size`, `totalCount`.

## Verification

- Unit tests (see `vitest-unit-testing`): `listEntries({ page: 0, size: 20 })` returns page + `totalCount`; `size: -1` / `page: -1` -> validation error; `size: 100000` is capped at `100`; `sort: "bogus,asc"` -> validation error; `search` filters before slicing; out-of-range page clamps.
- Manual TUI test with a large temp directory (500+ files): page navigation, filter resets to page 1, controls disabled at ends, log at `C:\Users\ramgi\.local\share\opencode\log\opencode.log` clean.

## Out of scope

- Contract docs and storage indexes: not part of the plugin.
- Row rendering and layout: see `plugin-architecture`.
- Error messages and logging: see `error-handling`.
