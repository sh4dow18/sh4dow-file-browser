import type { Plugin } from "@opencode/plugin/tui"
import { extOf, type TreeRow } from "./lib"

export type ExtKind = "code" | "data" | "doc" | "external" | "image" | "photo" | "shell" | "video"
export type ExtSpec = { icon?: string; kind?: ExtKind }

export const FOLDER_ICON = "\ue5ff"
export const FOLDER_OPEN_ICON = "\ue5fe"
export const FILE_ICON = "\uf15b"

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
  png: { icon: "\ue60d", kind: "photo" },
  jpg: { icon: "\ue60d", kind: "photo" },
  jpeg: { icon: "\ue60d", kind: "photo" },
  gif: { icon: "\ue60d", kind: "photo" },
  webp: { icon: "\ue60d", kind: "photo" },
  svg: { icon: "\u{f0721}", kind: "image" },
  ico: { icon: "\ue60d", kind: "image" },
  bmp: { icon: "\ue60d", kind: "image" },
  lock: { icon: "\ue672" },
  txt: { icon: "\u{f0219}" },
  pdf: { icon: "\ueaeb", kind: "external" },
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

const extsOfKind = (...kinds: ExtKind[]) =>
  new Set(
    Object.entries(EXTS)
      .filter(([, spec]) => spec.kind !== undefined && kinds.includes(spec.kind))
      .map(([ext]) => ext),
  )

export const PHOTO_EXTS = extsOfKind("photo")
export const VIDEO_EXTS = extsOfKind("video")
export const EXTERNAL_EXTS = extsOfKind("external")
export const MARKDOWN_EXTS = extsOfKind("doc")

export const iconFor = (
  row: TreeRow,
  open: boolean,
  theme: Plugin.Context["theme"],
): { glyph: string; color: string } => {
  if (row.dir) {
    return {
      glyph: open ? FOLDER_OPEN_ICON : FOLDER_ICON,
      color: theme.text.action.secondary.base,
    }
  }
  const spec = EXTS[extOf(row.name)]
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
  return {
    glyph: spec?.icon ?? FILE_ICON,
    color: kind ? colorByKind[kind] : theme.text.muted,
  }
}
