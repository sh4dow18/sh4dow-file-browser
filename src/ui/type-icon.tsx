/** @jsxImportSource @opentui/solid */
import type { JSX } from "@opentui/solid"
import { EXTS, FILE_ICON } from "../constants/filetypes"
import { extOf } from "../lib/paths"
import type { TypeIconProps } from "../types/components"
// Render the file-type glyph for a path using the shared extension table.
export function TypeIcon(props: TypeIconProps): JSX.Element {
  return (
    <text fg={props.color} wrapMode="none">
      {EXTS[extOf(props.path)]?.icon ?? FILE_ICON}
    </text>
  )
}
