// Bounded preview read with its mtime and truncation flag.
export type PreviewSource = {
  mtime: number
  text: string
  truncated: boolean
}
// Full text read under the editor limit; `tooLarge` blocks files that would overflow memory.
export type LimitedText = {
  text: string
  tooLarge: boolean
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
// View model rendered by the preview pane for the selected row.
export type PreviewView = {
  text: string
  note: string
  binary: boolean
}
