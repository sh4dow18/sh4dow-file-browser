// Route name shared by the slot filter, panel open calls and keymap command ids.
export const ROUTE = "sh4dow-file-browser"
// Retry cadence used while waiting for the router to land on the target session.
export const OPEN_RETRY_MS = 100
// Cap attempts so a missing session cannot leave a polling timer behind forever.
export const OPEN_MAX_ATTEMPTS = 60
// Vendored and generated directories never worth showing; .gitignore adds root-specific entries.
export const IGNORED = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  ".cache",
  ".next",
  ".turbo",
  ".svelte-kit",
  "target",
  "vendor",
  "__pycache__",
  ".venv",
])
// Preview budgets keep reads and rendered text bounded even for huge files.
export const PREVIEW_LINES = 500
export const PREVIEW_COLS = 400
export const PREVIEW_BYTES = 256 * 1024
// Cap cached preview payloads so navigating large trees does not grow memory without bound.
export const PREVIEW_CACHE_MAX = 200
// Edit guard prevents loading multi-megabyte files into the textarea.
export const EDIT_LIMIT_BYTES = 2 * 1024 * 1024
// Horizontal scroll commands step by this many columns per keypress.
export const SCROLL_STEP = 4
