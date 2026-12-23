import { appendFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"
// ── Types ──
// Minimal sync result used to branch on success without exceptions.
export type Result<T> = { ok: true; value: T } | { ok: false }
// ── Constants ──
// Mirror OpenCode's data directory so plugin errors land beside host logs.
export const LOG_FILE = path.join(
  process.env.XDG_DATA_HOME ?? path.join(homedir(), ".local", "share"),
  "opencode",
  "log",
  "opencode.log",
)
// ── Public API ──
// Append one normalized error record to the shared OpenCode log.
export const logError = (level: "error" | "warn" | "info", actionName: string, error: unknown): void => {
  // Normalize Error instances to name/message while still stringifying thrown non-errors.
  const detail = (error instanceof Error ? `${error.name}: ${error.message}` : String(error))
    // Collapse newlines and quotes so each record stays on one parseable log line.
    .replace(/[\r\n"]+/g, " ")
    // Cap detail length to avoid dumping huge payloads into the log.
    .slice(0, 300)
  // Prefix the plugin name and action so entries trace back to the failing call site.
  const timestamp = new Date().toISOString()
  const displayLevel = level.toUpperCase()
  const prefix = `timestamp=${timestamp} level=${displayLevel} message="sh4dow-file-browser ${actionName}"`
  const line = `${prefix} error="${detail}"\n`
  try {
    appendFileSync(LOG_FILE, line)
  } catch {
    // Logging must never break the TUI.
  }
}
// Async overload: resolves to a Result instead of rejecting so callers can branch on ok.
export function handleAsync<T>(fn: () => Promise<T>, actionName: string): Promise<Result<T>>
// Sync overload: returns a Result directly so sync callers do not need await.
export function handleAsync<T>(fn: () => T, actionName: string): Result<T>
export function handleAsync<T>(fn: () => T | Promise<T>, actionName: string): Result<T> | Promise<Result<T>> {
  try {
    const value = fn()
    // Promises map rejections to a failed Result; plain values can be wrapped immediately.
    if (value instanceof Promise) {
      return value.then(
        (resolved): Result<T> => {
          return {
            ok: true,
            value: resolved,
          }
        },
        (error: unknown): Result<T> => {
          logError("error", actionName, error)
          return { ok: false }
        },
      )
    }
    return {
      ok: true,
      value,
    }
  } catch (error) {
    // Synchronous throws follow the same logging path as async rejections.
    logError("error", actionName, error)
    return { ok: false }
  }
}
