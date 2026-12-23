import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { clampIndex, clipLines, extOf, filetypeFor, flattenTree, isBinaryText, parseGitignore, readHead } from "../lib"

describe("extOf", () => {
  it("returns the lowercase extension", () => expect(extOf("Panel.TSX")).toBe("tsx"))
  it("returns empty for dotfiles", () => expect(extOf(".gitignore")).toBe(""))
  it("returns empty without extension", () => expect(extOf("Makefile")).toBe(""))
})

describe("filetypeFor", () => {
  it("maps a known extension", () => expect(filetypeFor("a.tsx")).toBe("tsx"))
  it("falls back to text", () => expect(filetypeFor("a.unknown")).toBe("text"))
})

describe("clampIndex", () => {
  it("keeps the index in range", () => expect(clampIndex(5, 3)).toBe(2))
  it("never goes negative", () => expect(clampIndex(-2, 3)).toBe(0))
  it("handles an empty list", () => expect(clampIndex(4, 0)).toBe(0))
})

describe("clipLines", () => {
  it("keeps short text intact", () => expect(clipLines("a\nb", 5, 10)).toEqual({ text: "a\nb", total: 2 }))
  it("truncates lines and still counts all", () =>
    expect(clipLines("1\n2\n3", 2, 10)).toEqual({ text: "1\n2", total: 3 }))
  it("cuts long lines with an ellipsis", () => expect(clipLines("abcdef", 1, 3)).toEqual({ text: "abc…", total: 1 }))
  it("normalizes CRLF", () => expect(clipLines("a\r\nb", 5, 10).text).toBe("a\nb"))
})

describe("isBinaryText", () => {
  it("detects a null byte", () => expect(isBinaryText("a\0b")).toBe(true))
  it("accepts plain text", () => expect(isBinaryText("hola")).toBe(false))
})

describe("flattenTree", () => {
  const entries = (...names: [string, boolean][]) => names.map(([name, dir]) => ({ name, dir }))

  it("returns nothing for an empty root", () => {
    expect(flattenTree("root", {}, new Set())).toEqual([])
  })
  it("lists files and unexpanded dirs at depth 0", () => {
    const rows = flattenTree("root", { root: entries(["a.ts", false], ["dir", true]) }, new Set())
    expect(rows).toEqual([
      { path: path.join("root", "a.ts"), name: "a.ts", depth: 0, dir: false, guides: [] },
      { path: path.join("root", "dir"), name: "dir", depth: 0, dir: true, guides: [] },
    ])
  })
  it("walks expanded dirs with depth and continuation guides", () => {
    const dir = path.join("root", "dir")
    const rows = flattenTree(
      "root",
      { root: entries(["dir", true], ["z.ts", false]), [dir]: entries(["x.ts", false], ["y.ts", false]) },
      new Set([dir]),
    )
    expect(rows.map((row) => [row.name, row.depth, row.guides])).toEqual([
      ["dir", 0, []],
      ["x.ts", 1, [true]],
      ["y.ts", 1, [true]],
      ["z.ts", 0, []],
    ])
  })
  it("does not draw a guide under a last-child dir", () => {
    const dir = path.join("root", "last")
    const rows = flattenTree(
      "root",
      { root: entries(["last", true]), [dir]: entries(["in.ts", false]) },
      new Set([dir]),
    )
    expect(rows[1]?.guides).toEqual([false])
  })
  it("treats a missing dir listing as empty", () => {
    const dir = path.join("root", "dir")
    expect(flattenTree("root", { root: entries(["dir", true]) }, new Set([dir]))).toHaveLength(1)
  })
})

describe("readHead", () => {
  const withFile = (content: string, fn: (file: string) => void) => {
    const dir = mkdtempSync(path.join(tmpdir(), "sfb-"))
    const file = path.join(dir, "data.txt")
    writeFileSync(file, content)
    try {
      fn(file)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  it("reads the whole file when under the limit", () => {
    withFile("hola", (file) => expect(readHead(file, 100)).toEqual({ text: "hola", truncated: false }))
  })
  it("reads only the head and flags truncation", () => {
    withFile("a".repeat(50), (file) => expect(readHead(file, 10)).toEqual({ text: "a".repeat(10), truncated: true }))
  })
  it("throws for a missing file", () => {
    expect(() => readHead(path.join(tmpdir(), "sfb-missing.txt"), 10)).toThrow()
  })
})

describe("parseGitignore", () => {
  it("keeps plain names and strips trailing slashes", () => {
    expect(parseGitignore("dist/\ncoverage\n")).toEqual(new Set(["dist", "coverage"]))
  })
  it("skips comments, blanks, negations, wildcards and nested paths", () => {
    expect(parseGitignore("# note\n\n!keep\n*.log\nsrc/generated\n.env\n")).toEqual(new Set([".env"]))
  })
  it("dedupes entries", () => {
    expect(parseGitignore("tmp\ntmp/\n")).toEqual(new Set(["tmp"]))
  })
})
