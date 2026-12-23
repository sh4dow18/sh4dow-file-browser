import { spawn } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { parseGitignore, readHead, type TreeEntry } from "./lib"
import { handleAsync, logError, type Result } from "./logging"

export type PreviewSource = { mtime: number; text: string; truncated: boolean }

export const listEntries = (dir: string, ignored: ReadonlySet<string>): Result<TreeEntry[]> =>
  handleAsync(
    () =>
      readdirSync(dir, { withFileTypes: true })
        .filter((entry) => !ignored.has(entry.name))
        .map((entry) => ({
          name: entry.name,
          dir: entry.isDirectory(),
        }))
        .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)),
    "Tree.walk",
  )

export const readGitignore = (dir: string): Set<string> => {
  const target = path.join(dir, ".gitignore")
  if (!existsSync(target)) {
    return new Set()
  }
  const result = handleAsync(() => readFileSync(target, "utf8"), "Tree.walk")
  return result.ok ? parseGitignore(result.value) : new Set()
}

export const loadPreview = (filePath: string, limitBytes: number): Result<PreviewSource> =>
  handleAsync(() => {
    const mtime = statSync(filePath).mtimeMs
    return { mtime, ...readHead(filePath, limitBytes) }
  }, "Preview.load")

export const readTextLimited = (filePath: string, limitBytes: number): Result<{ text: string; tooLarge: boolean }> =>
  handleAsync(() => {
    if (statSync(filePath).size > limitBytes) {
      return { text: "", tooLarge: true }
    }
    return { text: readFileSync(filePath, "utf8"), tooLarge: false }
  }, "File.read")

export const saveText = (filePath: string, text: string): Result<void> =>
  handleAsync(() => {
    writeFileSync(filePath, text)
  }, "File.save")

export const openPath = (filePath: string, onFailure: () => void): Result<void> =>
  handleAsync(() => {
    const options = {
      detached: true,
      stdio: "ignore" as const,
    }
    const command = process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open"
    const child = spawn(command, [filePath], options)
    child.on("error", (error) => {
      logError("error", "External.open", error)
      onFailure()
    })
    child.unref()
  }, "External.open")
