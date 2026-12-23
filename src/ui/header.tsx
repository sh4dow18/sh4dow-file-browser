/** @jsxImportSource @opentui/solid */
import { TextAttributes } from "@opentui/core"
import type { JSX } from "@opentui/solid"
import { Show } from "solid-js"
import { FOLDER_ICON, FOLDER_OPEN_ICON } from "../constants/filetypes"
import { baseName } from "../lib/paths"
import { tr } from "../state/module"
import type { HeaderProps } from "../types/components"
import type { Status } from "../types/panel"

// Map status keys to localized text; saved uses its own success string.
const statusText = (value: Status): string => (value.key === "saved" ? tr().status.saved : tr().errors[value.key])
// Session header, project bar and transient status banner above the main split.
export function Header(props: HeaderProps): JSX.Element {
  const theme = props.context.theme
  return (
    <>
      {/* Session header: label, title fallback and available shortcut letters. */}
      <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2} flexDirection="row" gap={1}>
        <text fg={theme.text.base} attributes={TextAttributes.BOLD} wrapMode="none">
          {tr().session}
        </text>
        <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
          {props.title}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
          {props.projectOpen ? tr().closeProject : tr().openProject} {tr().closePanel} {tr().language}
        </text>
      </box>
      {/* One blank row separates the session header from the project bar. */}
      <box height={1} flexShrink={0} />
      {/* Project bar toggles the tree on click and shows the current contextual hint. */}
      <box
        height={1}
        flexShrink={0}
        paddingLeft={2}
        paddingRight={2}
        flexDirection="row"
        gap={1}
        onMouseUp={props.onToggleProject}
      >
        {/* Folder glyph plus root name; fall back to the full path when the basename is empty. */}
        <text fg={theme.text.action.primary.selected} wrapMode="none">
          {props.projectOpen ? FOLDER_OPEN_ICON : FOLDER_ICON} {baseName(props.root) || props.root}
        </text>
        {/* Current branch sits beside the project name in parentheses; hidden outside a git repository. */}
        <Show when={props.branch}>
          <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
            ({props.branch})
          </text>
        </Show>
        {/* Flexible spacer pushes the hint to the right edge. */}
        <text fg={theme.text.muted} wrapMode="none" flexGrow={1} />
        {/* Context hint changes with selection and edit mode. */}
        <text fg={theme.text.muted} wrapMode="none">
          {props.hint}
        </text>
      </box>
      {/* Error and saved status banner; hidden when there is no transient status. */}
      <Show when={props.status}>
        {(value) => (
          <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2}>
            <text
              fg={value().tone === "error" ? theme.text.feedback.error.base : theme.text.feedback.success.base}
              wrapMode="none"
              truncate
            >
              {statusText(value())}
            </text>
          </box>
        )}
      </Show>
    </>
  )
}
