import { spawn } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { parseGitignore, readHead, type TreeEntry } from "./lib"
import { handleAsync, logError, type Result } from "./logging"
// ── Types ──
// Bounded preview read with its mtime and truncation flag.
export type PreviewSource = {
  mtime: number
  text: string
  truncated: boolean
}
// Full text read under the editor limit; `tooLarge` blocks files that would overflow memory.
export type LimitedText = {
  text: string
  tooLarge: boolean
}
// ── Public API ──
// List one directory level with gitignored names already filtered out.
export const listEntries = (dir: string, ignored: ReadonlySet<string>): Result<TreeEntry[]> =>
  handleAsync(
    () =>
      readdirSync(dir, { withFileTypes: true })
        // Hide gitignored entries before building rows so callers never see them.
        .filter((entry) => !ignored.has(entry.name))
        .map((entry) => ({
          name: entry.name,
          dir: entry.isDirectory(),
        }))
        // Directories first, then case-aware locale order to match the tree UI expectation.
        .sort((left, right) => Number(right.dir) - Number(left.dir) || left.name.localeCompare(right.name)),
    "Tree.walk",
  )
// Read .gitignore names so the tree hides ignored entries.
export const readGitignore = (dir: string): Set<string> => {
  const target = path.join(dir, ".gitignore")
  // A missing .gitignore is normal; treat it as no ignored names.
  if (!existsSync(target)) {
    return new Set()
  }
  // Read failures are logged by handleAsync and degrade to an empty ignore set.
  const result = handleAsync(() => readFileSync(target, "utf8"), "Tree.walk")
  return result.ok ? parseGitignore(result.value) : new Set()
}
// Resolve the branch name shown next to the project header.
export const readGitBranch = (dir: string): string => {
  const dotGit = path.join(dir, ".git")
  // A missing .git is normal for a plain folder; show no branch.
  if (!existsSync(dotGit)) {
    return ""
  }
  // Worktrees and submodules point HEAD elsewhere through a "gitdir: <path>" file.
  const head = handleAsync(() => {
    const gitDir = statSync(dotGit).isDirectory()
      ? dotGit
      : path.resolve(dir, readFileSync(dotGit, "utf8").trim().replace(/^gitdir:\s*/, ""))
    return readFileSync(path.join(gitDir, "HEAD"), "utf8").trim()
  }, "Project.branch")
  // Read failures degrade to no branch instead of breaking the header.
  if (!head.ok) {
    return ""
  }
  // HEAD is "ref: refs/heads/<branch>" on a branch and a raw hash when detached.
  return head.value.startsWith("ref: refs/heads/")
    ? head.value.slice("ref: refs/heads/".length)
    : head.value.slice(0, 7)
}
// Read a bounded head of the file plus its mtime for cache invalidation.
export const loadPreview = (filePath: string, limitBytes: number): Result<PreviewSource> =>
  handleAsync(() => {
    // Capture mtime so cached previews can be invalidated when the file changes.
    const mtime = statSync(filePath).mtimeMs
    return {
      mtime,
      ...readHead(filePath, limitBytes),
    }
  }, "Preview.load")
// Read a full text file only when it fits under the editor limit.
export const readTextLimited = (filePath: string, limitBytes: number): Result<LimitedText> =>
  handleAsync(() => {
    // Check the size before reading so oversized files are never loaded into memory.
    if (statSync(filePath).size > limitBytes) {
      return {
        text: "",
        tooLarge: true,
      }
    }
    return {
      text: readFileSync(filePath, "utf8"),
      tooLarge: false,
    }
  }, "File.read")
// Persist the editor buffer back to disk as UTF-8.
export const saveText = (filePath: string, text: string): Result<void> =>
  handleAsync(() => {
    // Plain UTF-8 write keeps saved content identical to the editor buffer.
    writeFileSync(filePath, text)
  }, "File.save")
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
// ── Private helpers ──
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
