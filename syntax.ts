import type { Plugin } from "@opencode/plugin/tui"
// ── Types ──
// Scrollbar track colors resolved from the theme.
type ScrollbarTrackOptions = {
  backgroundColor: string
  foregroundColor: string
}
// Full scrollbox styling bundle consumed by every scrollable pane.
type ScrollProps = {
  wrapperOptions: {
    backgroundColor: string
  }
  viewportOptions: {
    backgroundColor: string
  }
  contentOptions: {
    backgroundColor: string
    [key: string]: unknown
  }
  horizontalScrollbarOptions: {
    showArrows: boolean
    height: number
    trackOptions: ScrollbarTrackOptions
  }
  verticalScrollbarOptions: {
    showArrows: boolean
    width: number
    trackOptions: ScrollbarTrackOptions
  }
}
// ── Constants ──
// Opaque panel background: the theme background may be transparent over the host wallpaper.
export const PANE_BG = "black"
// ── Public API ──
// Build scrollbox styling that keeps panel surfaces opaque and scrollbar colors aligned with the theme.
export const scrollProps = (theme: Plugin.Context["theme"], content: Record<string, unknown> = {}): ScrollProps => ({
  wrapperOptions: {
    backgroundColor: PANE_BG,
  },
  viewportOptions: {
    backgroundColor: PANE_BG,
  },
  contentOptions: {
    backgroundColor: PANE_BG,
    // Let callers extend content layout, for example flexDirection for row previews.
    ...content,
  },
  // Horizontal scrollbar: compact single-cell track without arrow buttons.
  horizontalScrollbarOptions: {
    showArrows: false,
    height: 1,
    trackOptions: {
      backgroundColor: PANE_BG,
      foregroundColor: theme.text.action.primary.selected,
    },
  },
  // Vertical scrollbar mirrors the horizontal styling for consistent panel chrome.
  verticalScrollbarOptions: {
    showArrows: false,
    width: 1,
    trackOptions: {
      backgroundColor: PANE_BG,
      foregroundColor: theme.text.action.primary.selected,
    },
  },
})
