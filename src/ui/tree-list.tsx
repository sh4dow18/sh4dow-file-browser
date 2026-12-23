/** @jsxImportSource @opentui/solid */
import { TextAttributes } from "@opentui/core"
import type { JSX } from "@opentui/solid"
import { Index } from "solid-js"
import { iconFor } from "../lib/filetypes"
import type { TreeListProps } from "../types/components"
import { PANE_BG, scrollProps } from "./theme"
// File tree pane: scrollable, position-keyed rows with indent guides and type glyphs.
export function TreeList(props: TreeListProps): JSX.Element {
  const theme = props.context.theme
  return (
    // Tree collapses to 20% while a file preview is open so both panes stay visible.
    <scrollbox
      ref={props.setListScrollRef}
      width={props.narrow ? "20%" : "100%"}
      flexGrow={0}
      flexShrink={0}
      minWidth={0}
      minHeight={0}
      scrollX
      scrollY
      {...scrollProps(theme)}
    >
      {/* Position-keyed rows keep the highlight bound to the selected index. */}
      <Index each={props.rows}>
        {(row, position) => (
          <box
            height={1}
            flexShrink={0}
            flexDirection="row"
            paddingLeft={3}
            width={props.listWidth}
            minWidth="100%"
            backgroundColor={position === props.index ? theme.text.action.primary.selected : undefined}
            onMouseUp={props.onRowMouseUp(position, row)}
          >
            {(() => {
              // Share active and icon locals across the row's sibling segments.
              const active = () => position === props.index
              const icon = () => iconFor(row(), props.expanded.has(row().path), theme)
              return (
                <>
                  {/* Indent guides preserve tree depth on every row. */}
                  <Index each={row().guides}>
                    {(continues) => (
                      <text fg={active() ? PANE_BG : theme.text.muted} wrapMode="none" flexShrink={0}>
                        {continues() ? "│ " : "  "}
                      </text>
                    )}
                  </Index>
                  {/* Folder or file-type glyph; active rows invert to stay readable on the highlight. */}
                  <text fg={active() ? PANE_BG : icon().color} wrapMode="none" flexShrink={0}>
                    {icon().glyph}{" "}
                  </text>
                  {/* Name uses folder color until the row is selected. */}
                  <text
                    fg={active() ? PANE_BG : row().dir ? theme.text.action.secondary.base : theme.text.base}
                    attributes={active() ? TextAttributes.BOLD : undefined}
                    wrapMode="none"
                  >
                    {row().name}
                  </text>
                </>
              )
            })()}
          </box>
        )}
      </Index>
    </scrollbox>
  )
}
