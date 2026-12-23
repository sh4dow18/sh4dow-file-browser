import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { parseGitignore } from "../lib/gitignore"
import { handleAsync } from "./logging"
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
      : path.resolve(
          dir,
          readFileSync(dotGit, "utf8")
            .trim()
            .replace(/^gitdir:\s*/, ""),
        )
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
