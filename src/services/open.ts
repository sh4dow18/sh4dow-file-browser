import { spawn } from "node:child_process"
import type { Result } from "../types/logging"
import { handleAsync, logError } from "./logging"
// Open a path with the native file handler of the platform.
export const openPath = (filePath: string, onFailure: () => void): Result<void> =>
  handleAsync(() => {
    // Detach the child and discard its stdio so the opener stays independent of the TUI process.
    const options = {
      detached: true,
      stdio: "ignore" as const,
    }
    const command = openerCommand()
    const child = spawn(command, [filePath], options)
    child.on("error", (error) => {
      // Report spawn failures through the log and let the caller react without throwing.
      logError("error", "External.open", error)
      onFailure()
    })
    // Allow the TUI process to exit while the external application stays open.
    child.unref()
  }, "External.open")
// Pick the native opener per platform so opening works without extra dependencies.
function openerCommand(): string {
  if (process.platform === "win32") {
    return "explorer"
  }
  if (process.platform === "darwin") {
    return "open"
  }
  return "xdg-open"
}
