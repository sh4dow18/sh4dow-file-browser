import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { readGitBranch } from "../src/services/git"

// Temp folders keep each case isolated from the real repository.
const roots: string[] = []
const makeRoot = (): string => {
  const root = mkdtempSync(path.join(tmpdir(), "sh4dow-branch-"))
  roots.push(root)
  return root
}
afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})
describe("readGitBranch", () => {
  it("reads the branch from .git/HEAD", () => {
    const root = makeRoot()
    mkdirSync(path.join(root, ".git"))
    writeFileSync(path.join(root, ".git", "HEAD"), "ref: refs/heads/develop\n")
    expect(readGitBranch(root)).toBe("develop")
  })
  it("follows a worktree gitdir pointer", () => {
    const root = makeRoot()
    const gitDir = path.join(root, "real-git")
    mkdirSync(gitDir)
    writeFileSync(path.join(gitDir, "HEAD"), "ref: refs/heads/feature-x\n")
    writeFileSync(path.join(root, ".git"), `gitdir: ${gitDir}\n`)
    expect(readGitBranch(root)).toBe("feature-x")
  })
  it("returns the short hash when HEAD is detached", () => {
    const root = makeRoot()
    mkdirSync(path.join(root, ".git"))
    writeFileSync(path.join(root, ".git", "HEAD"), "0123456789abcdef0123456789abcdef01234567\n")
    expect(readGitBranch(root)).toBe("0123456")
  })
  it("returns empty outside a git repository", () => {
    expect(readGitBranch(makeRoot())).toBe("")
  })
})
