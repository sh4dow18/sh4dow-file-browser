// Preview and color category of an extension; an absent kind means generic file handling.
export type ExtKind = "code" | "data" | "doc" | "external" | "image" | "photo" | "shell" | "video"
// Per-extension metadata: `icon` is the tree glyph and `kind` selects preview behavior.
export type ExtSpec = { icon?: string; kind?: ExtKind }
// Glyph and theme color resolved for one tree row.
export type FileGlyph = {
  glyph: string
  color: string
}
