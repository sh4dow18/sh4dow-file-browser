import { appendFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"

export const LOG_FILE = path.join(
  process.env.XDG_DATA_HOME ?? path.join(homedir(), ".local", "share"),
  "opencode",
  "log",
  "opencode.log",
)

export type Result<T> = { ok: true; value: T } | { ok: false }

export const logError = (level: "error" | "warn" | "info", actionName: string, error: unknown) => {
  const detail = (error instanceof Error ? `${error.name}: ${error.message}` : String(error))
    .replace(/[\r\n"]+/g, " ")
    .slice(0, 300)
  const line = `timestamp=${new Date().toISOString()} level=${level.toUpperCase()} message="sh4dow-file-browser ${actionName}" error="${detail}"\n`
  try {
    appendFileSync(LOG_FILE, line)
  } catch {
    // Logging must never break the TUI.
  }
}

export function handleAsync<T>(fn: () => Promise<T>, actionName: string): Promise<Result<T>>
export function handleAsync<T>(fn: () => T, actionName: string): Result<T>
export function handleAsync<T>(fn: () => T | Promise<T>, actionName: string): Result<T> | Promise<Result<T>> {
  try {
    const value = fn()
    if (value instanceof Promise) {
      return value.then(
        (resolved): Result<T> => ({ ok: true, value: resolved }),
        (error: unknown): Result<T> => {
          logError("error", actionName, error)
          return { ok: false }
        },
      )
    }
    return { ok: true, value }
  } catch (error) {
    logError("error", actionName, error)
    return { ok: false }
  }
}
