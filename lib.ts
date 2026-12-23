import { closeSync, fstatSync, openSync, readSync } from "node:fs"
import path from "node:path"

const FILETYPES: Record<string, string> = {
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

export const extOf = (name: string) => path.extname(name).slice(1).toLowerCase()

export const baseName = (target: string): string => path.basename(target)

export const parentOf = (target: string): string => path.dirname(target)

export const filetypeFor = (name: string) => FILETYPES[extOf(name)] ?? "text"

export const clampIndex = (index: number, total: number) => Math.max(0, Math.min(index, total - 1))

export const clipLines = (text: string, maxLines: number, maxCols: number): { text: string; total: number } => {
  const all = text.split(/\r?\n/)
  const lines = all.slice(0, maxLines).map((line) => (line.length > maxCols ? `${line.slice(0, maxCols)}…` : line))
  return {
    text: lines.join("\n"),
    total: all.length,
  }
}

export const isBinaryText = (text: string) => text.includes("\0")

export type TreeEntry = { name: string; dir: boolean }
export type TreeRow = { path: string; name: string; depth: number; dir: boolean; guides: boolean[] }

export const flattenTree = (
  root: string,
  dirs: Record<string, TreeEntry[]>,
  expanded: ReadonlySet<string>,
): TreeRow[] => {
  const out: TreeRow[] = []
  const walk = (dir: string, depth: number, parentGuides: boolean[]) => {
    const entries = dirs[dir] ?? []
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]
      if (!entry) {
        continue
      }
      const target = path.join(dir, entry.name)
      out.push({
        path: target,
        name: entry.name,
        depth,
        dir: entry.dir,
        guides: parentGuides,
      })
      if (entry.dir && expanded.has(target)) walk(target, depth + 1, [...parentGuides, i < entries.length - 1])
    }
  }
  walk(root, 0, [])
  return out
}

export const readHead = (filePath: string, limitBytes: number): { text: string; truncated: boolean } => {
  const fd = openSync(filePath, "r")
  try {
    const size = fstatSync(fd).size
    const length = Math.min(size, limitBytes)
    const buffer = Buffer.alloc(length)
    const bytes = readSync(fd, buffer, 0, length, 0)
    return {
      text: buffer.subarray(0, bytes).toString("utf8"),
      truncated: size > limitBytes,
    }
  } finally {
    closeSync(fd)
  }
}

export const parseGitignore = (text: string): Set<string> => {
  const names = new Set<string>()
  for (const raw of text.split("\n")) {
    const name = raw.trim().replace(/\/+$/, "")
    if (!name || name.startsWith("#") || name.startsWith("!") || name.includes("/") || name.includes("*")) {
      continue
    }
    names.add(name)
  }
  return names
}
