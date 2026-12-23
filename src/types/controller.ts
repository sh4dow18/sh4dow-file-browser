import type { KeymapCommand } from "@opencode/plugin/tui/context"
// Registered keymap controller published by the mounted panel.
export interface Controller {
  enabled: () => boolean
  keys: () => KeymapCommand[]
}
