import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

// Bun only reads the tsconfig of the running project, so every shipped TSX module needs the pragma.
const PRAGMA = "/** @jsxImportSource @opentui/solid */"
const TSX_FILES = [
  "tui.tsx",
  ...readdirSync("src", { recursive: true })
    .map((entry) => path.join("src", String(entry)))
    .filter((entry) => entry.endsWith(".tsx")),
]

describe("jsx runtime", () => {
  // Without the pragma Bun falls back to the React runtime, which the package does not depend on.
  it.each(TSX_FILES)("%s declares the solid jsx runtime", (file) => {
    expect(readFileSync(file, "utf8").startsWith(PRAGMA)).toBe(true)
  })
})
