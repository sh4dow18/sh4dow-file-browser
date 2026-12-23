import type { Plugin } from "@opencode/plugin/tui"

// ── Types ──

type ScrollbarTrackOptions = {
  backgroundColor: string
  foregroundColor: string
}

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

// Contrast background for panel areas: the theme may be transparent.
export const PANE_BG = "black"

// ── Public API ──

// Resolve an opaque background: transparent themes would let panel content bleed through.
export const solidBg = (theme: Plugin.Context["theme"]): string => {
  if (theme.background.base === "transparent") {
    return PANE_BG
  }
  return theme.background.base
}

// Build scrollbox styling that keeps panel surfaces opaque and scrollbar colors aligned with the theme.
export const scrollProps = (theme: Plugin.Context["theme"], content: Record<string, unknown> = {}): ScrollProps => ({
  wrapperOptions: {
    backgroundColor: solidBg(theme),
  },
  viewportOptions: {
    backgroundColor: solidBg(theme),
  },
  contentOptions: {
    backgroundColor: solidBg(theme),
    // Let callers extend content layout, for example flexDirection for row previews.
    ...content,
  },
  // Horizontal scrollbar: compact single-cell track without arrow buttons.
  horizontalScrollbarOptions: {
    showArrows: false,
    height: 1,
    trackOptions: {
      backgroundColor: solidBg(theme),
      foregroundColor: theme.text.action.primary.selected,
    },
  },
  // Vertical scrollbar mirrors the horizontal styling for consistent panel chrome.
  verticalScrollbarOptions: {
    showArrows: false,
    width: 1,
    trackOptions: {
      backgroundColor: solidBg(theme),
      foregroundColor: theme.text.action.primary.selected,
    },
  },
})
