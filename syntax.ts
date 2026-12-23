import type { Plugin } from "@opencode/plugin/tui"

// Contrast background for panel areas: the theme may be transparent.
export const PANE_BG = "black"

export const solidBg = (theme: Plugin.Context["theme"]): string =>
  theme.background.base === "transparent" ? PANE_BG : theme.background.base

export const scrollProps = (theme: Plugin.Context["theme"], content: Record<string, unknown> = {}) => ({
  wrapperOptions: { backgroundColor: solidBg(theme) },
  viewportOptions: { backgroundColor: solidBg(theme) },
  contentOptions: {
    backgroundColor: solidBg(theme),
    ...content,
  },
  horizontalScrollbarOptions: {
    showArrows: false,
    height: 1,
    trackOptions: {
      backgroundColor: solidBg(theme),
      foregroundColor: theme.text.action.primary.selected,
    },
  },
  verticalScrollbarOptions: {
    showArrows: false,
    width: 1,
    trackOptions: {
      backgroundColor: solidBg(theme),
      foregroundColor: theme.text.action.primary.selected,
    },
  },
})
