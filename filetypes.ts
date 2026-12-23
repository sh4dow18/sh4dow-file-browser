import type { Plugin } from "@opencode/plugin/tui"
import { extOf, type TreeRow } from "./lib"
// Preview and color category of an extension; an absent kind means generic file handling.
export type ExtKind = "code" | "data" | "doc" | "external" | "image" | "photo" | "shell" | "video"
// Per-extension metadata: `icon` is the tree glyph and `kind` selects preview behavior.
export type ExtSpec = { icon?: string; kind?: ExtKind }
// Glyph and theme color resolved for one tree row.
export type FileGlyph = {
  glyph: string
  color: string
}
// Nerd Font glyphs for tree rows: closed folder, open folder and generic file fallback.
export const FOLDER_ICON: string = "\ue5ff"
export const FOLDER_OPEN_ICON: string = "\ue5fe"
export const FILE_ICON: string = "\uf15b"
// Extension catalog keyed by lowercase extension (no dot). `icon` overrides the
// generic file glyph in the tree, while `kind` drives preview behavior and icon
// color; entries without `kind` stay on plain-text preview with a muted color.
export const EXTS: Record<string, ExtSpec> = {
  ts: { icon: "\ue628", kind: "code" },
  tsx: { icon: "\ue7ba", kind: "code" },
  js: { icon: "\ue60c", kind: "code" },
  jsx: { icon: "\ue625", kind: "code" },
  mjs: { icon: "\ue60c", kind: "code" },
  cjs: { icon: "\ue60c", kind: "code" },
  json: { icon: "\ue60b", kind: "data" },
  jsonc: { icon: "\ue60b", kind: "data" },
  md: { icon: "\uf48a", kind: "doc" },
  mdx: { icon: "\uf48a", kind: "doc" },
  markdown: { kind: "doc" },
  yaml: { icon: "\ue8eb", kind: "data" },
  yml: { icon: "\ue8eb", kind: "data" },
  toml: { icon: "\ue6b2", kind: "data" },
  ini: { icon: "\ue615", kind: "data" },
  sh: { icon: "\ue795", kind: "shell" },
  bash: { icon: "\ue760", kind: "shell" },
  zsh: { icon: "\ue795", kind: "shell" },
  ps1: { icon: "\u{f0a0a}", kind: "shell" },
  py: { icon: "\ue606" },
  rs: { icon: "\ue68b" },
  go: { icon: "\ue627" },
  html: { icon: "\ue736" },
  htm: { icon: "\ue60e" },
  css: { icon: "\ue6b8" },
  scss: { icon: "\ue603" },
  sql: { icon: "\ue706" },
  c: { icon: "\ue61e" },
  h: { icon: "\uf0fd" },
  cpp: { icon: "\ue61d" },
  cc: { icon: "\ue61d" },
  hpp: { icon: "\uf0fd" },
  java: { icon: "\ue738" },
  kt: { icon: "\ue634" },
  lua: { icon: "\ue620" },
  php: { icon: "\ue608" },
  rb: { icon: "\ue791" },
  swift: { icon: "\ue755" },
  xml: { icon: "\u{f05c0}" },
  // Raster photo formats: `photo` kind feeds PHOTO_EXTS and enables the in-panel image preview.
  png: { icon: "\ue60d", kind: "photo" },
  jpg: { icon: "\ue60d", kind: "photo" },
  jpeg: { icon: "\ue60d", kind: "photo" },
  gif: { icon: "\ue60d", kind: "photo" },
  webp: { icon: "\ue60d", kind: "photo" },
  // Vector and bitmap images outside PHOTO_EXTS: `image` kind only colors the tree icon.
  svg: { icon: "\u{f0721}", kind: "image" },
  ico: { icon: "\ue60d", kind: "image" },
  bmp: { icon: "\ue60d", kind: "image" },
  lock: { icon: "\ue672" },
  txt: { icon: "\u{f0219}" },
  // External documents: preview shows only the extension and opening delegates to the system app.
  pdf: { icon: "\ueaeb", kind: "external" },
  // Video containers: no in-panel playback, so preview is blocked and points to the system app.
  mp4: { icon: "\uf03d", kind: "video" },
  mkv: { icon: "\uf03d", kind: "video" },
  mov: { icon: "\uf03d", kind: "video" },
  avi: { icon: "\uf03d", kind: "video" },
  webm: { icon: "\uf03d", kind: "video" },
  m4v: { icon: "\uf03d", kind: "video" },
  wmv: { icon: "\uf03d", kind: "video" },
  flv: { icon: "\uf03d", kind: "video" },
  mpg: { icon: "\uf03d", kind: "video" },
  mpeg: { icon: "\uf03d", kind: "video" },
  ogv: { icon: "\uf03d", kind: "video" },
  "3gp": { icon: "\uf03d", kind: "video" },
  // Office documents and ebooks reuse the external-document behavior grouped by icon family.
  doc: { icon: "\uf1c2", kind: "external" },
  docx: { icon: "\uf1c2", kind: "external" },
  odt: { icon: "\uf1c2", kind: "external" },
  rtf: { icon: "\uf1c2", kind: "external" },
  xls: { icon: "\uf1c3", kind: "external" },
  xlsx: { icon: "\uf1c3", kind: "external" },
  ods: { icon: "\uf1c3", kind: "external" },
  ppt: { icon: "\uf1c4", kind: "external" },
  pptx: { icon: "\uf1c4", kind: "external" },
  odp: { icon: "\uf1c4", kind: "external" },
  epub: { icon: "\uf02d", kind: "external" },
  zip: { icon: "\uf410" },
  log: { icon: "\u{f0331}" },
  makefile: { icon: "\ue779" },
}
// Extension sets consumed by tui for preview selection and action gating, derived
// from EXTS so each kind definition stays single-source.
export const PHOTO_EXTS: Set<string> = extsOfKind("photo")
export const VIDEO_EXTS: Set<string> = extsOfKind("video")
export const EXTERNAL_EXTS: Set<string> = extsOfKind("external")
export const MARKDOWN_EXTS: Set<string> = extsOfKind("doc")
// Resolves glyph and theme color for a tree row: folders switch open/closed glyphs,
// files use their extension metadata with a generic muted fallback.
export const iconFor = (
  row: TreeRow,
  open: boolean,
  theme: Plugin.Context["theme"],
): FileGlyph => {
  // Directories use the open/closed folder glyph and stay secondary in the tree.
  if (row.dir) {
    return {
      glyph: open ? FOLDER_OPEN_ICON : FOLDER_ICON,
      color: theme.text.action.secondary.base,
    }
  }
  const spec = EXTS[extOf(row.name)]
  // Theme syntax tokens keep every extension kind distinct without hardcoded colors.
  const colorByKind: Record<ExtKind, string> = {
    code: theme.syntax.function,
    data: theme.syntax.number,
    doc: theme.markdown.link,
    external: theme.text.muted,
    image: theme.syntax.type,
    photo: theme.syntax.type,
    shell: theme.syntax.string,
    video: theme.text.muted,
  }
  const kind = spec?.kind
  // Unknown extensions keep the generic file glyph and muted color instead of guessing a kind.
  return {
    glyph: spec?.icon ?? FILE_ICON,
    color: kind ? colorByKind[kind] : theme.text.muted,
  }
}
// Filters EXTS by kind; hoisted as a declaration so the exported sets above can call it during module initialization.
function extsOfKind(...kinds: ExtKind[]): Set<string> {
  return new Set(
    Object.entries(EXTS)
      .filter(([, spec]) => spec.kind !== undefined && kinds.includes(spec.kind))
      .map(([ext]) => ext),
  )
}
