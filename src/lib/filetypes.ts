import type { Plugin } from "@opencode/plugin/tui"
import { EXTS, FILE_ICON, FOLDER_ICON, FOLDER_OPEN_ICON } from "../constants/filetypes"
import type { ExtKind, FileGlyph } from "../types/filetypes"
import type { TreeRow } from "../types/tree"
import { extOf } from "./paths"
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
