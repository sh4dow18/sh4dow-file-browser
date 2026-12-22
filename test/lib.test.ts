import { describe, expect, it } from "vitest"
import { clampIndex, clipLines, extOf, filetypeFor, isBinaryText } from "../lib"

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
  it("truncates lines and still counts all", () => expect(clipLines("1\n2\n3", 2, 10)).toEqual({ text: "1\n2", total: 3 }))
  it("cuts long lines with an ellipsis", () => expect(clipLines("abcdef", 1, 3)).toEqual({ text: "abc…", total: 1 }))
  it("normalizes CRLF", () => expect(clipLines("a\r\nb", 5, 10).text).toBe("a\nb"))
})

describe("isBinaryText", () => {
  it("detects a null byte", () => expect(isBinaryText("a\0b")).toBe(true))
  it("accepts plain text", () => expect(isBinaryText("hola")).toBe(false))
})
