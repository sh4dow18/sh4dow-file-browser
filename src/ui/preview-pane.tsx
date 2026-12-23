import type { JSX } from "@opentui/solid"
import { Show } from "solid-js"
import { filetypeFor } from "../lib/paths"
import { tr } from "../state/module"
import type { PreviewPaneProps } from "../types/components"
import { TypeIcon } from "./type-icon"
import { scrollProps } from "./theme"
// Non-edit preview: path header, media and binary fallbacks, then text or markdown.
export function PreviewPane(props: PreviewPaneProps): JSX.Element {
  const theme = props.context.theme
  return (
    <>
      {/* Path plus preview note; the path truncates while the note stays visible. */}
      <box height={1} flexShrink={0} paddingLeft={1} paddingRight={1} flexDirection="row" gap={1}>
        <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
          {props.selected?.path ?? ""}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
          {props.preview.note}
        </text>
      </box>
      {/* Image files render directly through the host image primitive. */}
      <Show when={props.selectedImage}>
        <image source={props.selected?.path ?? ""} fit="fit" flexGrow={1} minHeight={0} />
      </Show>
      {/* Videos and host-owned files cannot render inline; offer external open instead. */}
      <Show when={props.selectedVideo || props.selectedExternal}>
        <box
          flexGrow={1}
          minHeight={0}
          alignItems="center"
          justifyContent="center"
          flexDirection="column"
          gap={1}
        >
          {/* biome-ignore format: keep custom component props one per line */}
          <TypeIcon
            path={props.selected?.path ?? ""}
            color={theme.text.muted}
          />
          <text fg={theme.text.muted}>
            {props.selectedVideo ? tr().preview.cannotViewAudio : tr().preview.cannotView}
          </text>
          {/* Clickable action opens the file with the host application. */}
          <text fg={theme.text.action.primary.selected} onMouseUp={props.onOpenExternally}>
            {tr().preview.openExternal}
          </text>
        </box>
      </Show>
      {/* Binary files that are not media/external get a simple fallback with the glyph. */}
      <Show when={!props.selectedImage && !props.selectedVideo && !props.selectedExternal && props.preview.binary}>
        <box
          flexGrow={1}
          minHeight={0}
          alignItems="center"
          justifyContent="center"
          flexDirection="column"
          gap={1}
        >
          {/* biome-ignore format: keep custom component props one per line */}
          <TypeIcon
            path={props.selected?.path ?? ""}
            color={theme.text.muted}
          />
          <text fg={theme.text.muted}>{tr().preview.binaryFile}</text>
        </box>
      </Show>
      {/* Text preview: markdown can render formatted or raw, everything else uses code. */}
      <Show when={!props.selectedImage && !props.preview.binary}>
        {/* Spacer keeps the preview body clear of the path header. */}
        <box height={1} flexShrink={0} />
        {/* Scrollbox allows horizontal and vertical movement of large previews. */}
        <scrollbox
          ref={props.setPreviewScrollRef}
          flexGrow={1}
          minHeight={0}
          scrollX
          scrollY
          {...scrollProps(theme, { flexDirection: "row" })}
        >
          <Show
            when={props.markdownMode}
            fallback={
              <code
                content={props.preview.text}
                filetype={filetypeFor(props.selected?.name ?? "")}
                syntaxStyle={props.syntax}
                width={props.previewWidth}
                wrapMode="none"
                conceal={false}
              />
            }
          >
            <markdown content={props.preview.text} syntaxStyle={props.syntax} flexGrow={1} />
          </Show>
        </scrollbox>
      </Show>
    </>
  )
}
