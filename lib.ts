import { closeSync, fstatSync, openSync, readSync } from "node:fs"
import path from "node:path"
// ── Types ──
// One directory entry as returned by the fs listing.
export type TreeEntry = {
  name: string
  dir: boolean
}
// Flattened row rendered by the tree, with depth and guide columns.
export type TreeRow = {
  path: string
  name: string
  depth: number
  dir: boolean
  guides: boolean[]
}
// Visible text window returned by clipLines plus the original line count.
export type ClippedText = {
  text: string
  total: number
}
// Bounded head of a file returned by readHead plus its truncation flag.
export type HeadText = {
  text: string
  truncated: boolean
}
// ── Constants ──
// Maps file extensions to the language names expected by the preview highlighter.
const filetypesByExtension: Record<string, string> = {
  ts: "typescript",
  tsx: "tsx",
  js: "javascript",
  jsx: "jsx",
  mjs: "javascript",
  cjs: "javascript",
  json: "json",
  jsonc: "json",
  md: "markdown",
  mdx: "markdown",
  py: "python",
  rs: "rust",
  go: "go",
  html: "html",
  htm: "html",
  css: "css",
  scss: "scss",
  yaml: "yaml",
  yml: "yaml",
  toml: "toml",
  ini: "ini",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  ps1: "powershell",
  sql: "sql",
  c: "c",
  h: "c",
  cpp: "cpp",
  cc: "cpp",
  hpp: "cpp",
  java: "java",
  kt: "kotlin",
  lua: "lua",
  php: "php",
  rb: "ruby",
  swift: "swift",
  xml: "xml",
}
// ── Public API ──
// Extension without the leading dot, lowercased so lookups stay case-insensitive.
export const extOf = (name: string): string => path.extname(name).slice(1).toLowerCase()
// Path helpers used by the tree rows and the project header.
export const baseName = (target: string): string => path.basename(target)
export const parentOf = (target: string): string => path.dirname(target)
// Unknown extensions fall back to plain text so preview never requests a missing grammar.
export const filetypeFor = (name: string): string => filetypesByExtension[extOf(name)] ?? "text"
// Clamp between zero and the last valid index; empty lists collapse to zero to keep selections valid.
export const clampIndex = (index: number, total: number): number => Math.max(0, Math.min(index, total - 1))
// Clip a text block to a visible window of lines and columns.
export const clipLines = (text: string, maxLines: number, maxCols: number): ClippedText => {
  // Split on both line endings so Windows files clip the same way as Unix ones.
  const allLines = text.split(/\r?\n/)
  // Keep only the visible window and mark clipped rows with an ellipsis.
  const visibleLines = allLines
    .slice(0, maxLines)
    .map((line) => (line.length > maxCols ? `${line.slice(0, maxCols)}…` : line))
  return {
    text: visibleLines.join("\n"),
    // Report the original line count so callers can render truncation state.
    total: allLines.length,
  }
}
// NUL bytes are the cheap heuristic for binary content that must not render as text.
export const isBinaryText = (text: string): boolean => text.includes("\0")
// Flatten cached directory listings into the visible rows for the current expansion state.
export const flattenTree = (
  root: string,
  dirs: Record<string, TreeEntry[]>,
  expanded: ReadonlySet<string>,
): TreeRow[] => {
  const rows: TreeRow[] = []
  // Depth-first walk appends rows in the exact order they appear on screen.
  walkTree(root, 0, [], dirs, expanded, rows)
  return rows
}
// Read a bounded head of a file as UTF-8 text.
export const readHead = (filePath: string, limitBytes: number): HeadText => {
  const descriptor = openSync(filePath, "r")
  try {
    // Read at most limitBytes from the start to bound preview memory use.
    const size = fstatSync(descriptor).size
    const length = Math.min(size, limitBytes)
    const buffer = Buffer.alloc(length)
    // A read can return fewer bytes than requested; decode only the slice that was filled.
    const bytesRead = readSync(descriptor, buffer, 0, length, 0)
    return {
      // UTF-8 decode the byte slice so multibyte characters at the cutoff stay intact.
      text: buffer.subarray(0, bytesRead).toString("utf8"),
      // Report whether the file continues past the requested head window.
      truncated: size > limitBytes,
    }
  } finally {
    // Always close the descriptor, including when stat or read throws.
    closeSync(descriptor)
  }
}
// Collect plain ignored names from a .gitignore body.
export const parseGitignore = (text: string): Set<string> => {
  const names = new Set<string>()
  // Split on LF only; trim handles any CR left from CRLF line endings.
  for (const rawLine of text.split("\n")) {
    // Trim whitespace and trailing slashes so "dist/" still matches the directory name.
    const name = rawLine.trim().replace(/\/+$/, "")
    // Skip blanks, comments, negations, path patterns and globs: the tree only filters plain names.
    if (!name || name.startsWith("#") || name.startsWith("!") || name.includes("/") || name.includes("*")) {
      continue
    }
    names.add(name)
  }
  return names
}
// ── Private helpers ──
// Recursive walk shared by flattenTree; parentGuides carries connector state for the current depth.
function walkTree(
  dir: string,
  depth: number,
  parentGuides: boolean[],
  dirs: Record<string, TreeEntry[]>,
  expanded: ReadonlySet<string>,
  rows: TreeRow[],
): void {
  const entries = dirs[dir] ?? []
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    // Skip holes in the list so one missing entry cannot break rendering.
    if (!entry) {
      continue
    }
    const target = path.join(dir, entry.name)
    rows.push({
      path: target,
      name: entry.name,
      depth,
      dir: entry.dir,
      guides: parentGuides,
    })
    // Recurse only into expanded directories; add the sibling flag for the next guide column.
    if (entry.dir && expanded.has(target)) {
      walkTree(target, depth + 1, [...parentGuides, i < entries.length - 1], dirs, expanded, rows)
    }
  }
}
