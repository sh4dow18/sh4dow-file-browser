import type { Plugin } from "@opencode/plugin/tui"
import type { PanelInput } from "@opencode/plugin/tui/context"
import type { ScrollBoxRenderable, SyntaxStyle, TextareaRenderable } from "@opentui/core"
import type { EditorBuffer, McpServer, Status } from "./panel"
import type { PreviewView } from "./preview"
import type { TreeRow } from "./tree"
// Props of the file-type glyph.
export type TypeIconProps = {
  path: string
  color: string
}
// Props of the panel mounted in the session.panel slot.
export type SessionSidebarProps = {
  context: Plugin.Context
  panel: PanelInput
}
// Props of the session header, project bar and status banner.
export type HeaderProps = {
  context: Plugin.Context
  title: string
  projectOpen: boolean
  root: string
  branch: string
  hint: string
  status: Status | undefined
  onToggleProject: () => void
}
// Props of the file tree pane.
export type TreeListProps = {
  context: Plugin.Context
  rows: TreeRow[]
  index: number
  expanded: ReadonlySet<string>
  listWidth: number
  narrow: boolean
  onRowMouseUp: (position: number, row: () => TreeRow) => () => void
  setListScrollRef: (element: ScrollBoxRenderable) => void
}
// Props of the non-edit preview pane.
export type PreviewPaneProps = {
  context: Plugin.Context
  syntax: SyntaxStyle
  selected: TreeRow | undefined
  preview: PreviewView
  markdownMode: boolean
  selectedImage: boolean
  selectedVideo: boolean
  selectedExternal: boolean
  previewWidth: number
  setPreviewScrollRef: (element: ScrollBoxRenderable) => void
  onOpenExternally: () => void
}
// Props of the editor pane shown while editing.
export type EditorPaneProps = {
  context: Plugin.Context
  file: EditorBuffer
  setEditorRef: (element: TextareaRenderable) => void
}
// Props of the MCP status footer.
export type FooterProps = {
  context: Plugin.Context
  servers: McpServer[]
}
