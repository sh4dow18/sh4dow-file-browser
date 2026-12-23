/** @jsxImportSource @opentui/solid */
import type { JSX } from "@opentui/solid"
import { For } from "solid-js"
import type { FooterProps } from "../types/components"
// MCP server status footer lists each server with its connection state.
export function Footer(props: FooterProps): JSX.Element {
  const theme = props.context.theme
  return (
    <box
      flexShrink={0}
      flexDirection="row"
      flexWrap="wrap"
      gap={1}
      rowGap={0}
      paddingLeft={2}
      paddingRight={2}
      paddingTop={1}
      paddingBottom={1}
    >
      <For each={props.servers}>
        {(server) => (
          <box flexDirection="row" gap={1}>
            {/* Connected servers use success color; failures use error color. */}
            <text
              fg={
                server.status.status === "connected" ? theme.text.feedback.success.base : theme.text.feedback.error.base
              }
              wrapMode="none"
            >
              ●
            </text>
            <text fg={theme.text.muted} wrapMode="none">
              {server.name}
            </text>
          </box>
        )}
      </For>
    </box>
  )
}
