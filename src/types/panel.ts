import type { ErrorKey, Locale } from "./strings"
// Banner state for errors and save confirmations; keys map to centralized strings.
export type Status = {
  key: ErrorKey | "saved"
  tone: "error" | "success"
}
// Memory-stored panel layout; the open state lives only for the current session.
export type LayoutMemory = {
  open: boolean
}
// Persisted language choice so the next panel opens in the same locale.
export type LanguageMemory = {
  locale: Locale
}
// Open editor buffer; a null signal value means the preview view is active.
export type EditorBuffer = {
  path: string
  text: string
}
// Scroll delta accepted by ScrollBox.scrollBy.
export type ScrollDelta = {
  x: number
  y: number
}
// MCP server summary rendered by the footer.
export type McpServer = {
  name: string
  status: {
    status: string
  }
}
