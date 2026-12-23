/** @jsxImportSource @opentui/solid */
import type { JSX } from "@opentui/solid"
import type { EditorPaneProps } from "../types/components"
import { PANE_BG } from "./theme"
// Editor replaces the preview while editing; keyed remounts per file buffer.
export function EditorPane(props: EditorPaneProps): JSX.Element {
  const theme = props.context.theme
  return (
    <textarea
      ref={props.setEditorRef}
      initialValue={props.file.text}
      flexGrow={1}
      minHeight={0}
      backgroundColor={PANE_BG}
      focusedBackgroundColor={PANE_BG}
      textColor={theme.text.base}
      focusedTextColor={theme.text.base}
    />
  )
}
