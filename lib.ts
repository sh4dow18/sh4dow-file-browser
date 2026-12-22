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

export const filetypeFor = (name: string) => FILETYPES[extOf(name)] ?? "text"

export const clampIndex = (index: number, total: number) => Math.max(0, Math.min(index, total - 1))

export const clipLines = (text: string, maxLines: number, maxCols: number) => {
  const all = text.split(/\r?\n/)
  const lines = all.slice(0, maxLines).map((line) => (line.length > maxCols ? `${line.slice(0, maxCols)}…` : line))
  return { text: lines.join("\n"), total: all.length }
}

export const isBinaryText = (text: string) => text.includes("\0")
