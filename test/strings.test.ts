import { describe, expect, it } from "vitest"
import { MESSAGES } from "../src/strings"

// Flattens nested catalog groups into dotted key paths because comparing only top-level
// keys would miss keys added or removed inside a group.
const shape = (value: unknown, prefix = ""): string[] => {
  // Strings and functions are leaf messages; plain objects recurse into their keys.
  if (typeof value === "object" && value !== null) {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => shape(child, `${prefix}${key}.`))
  }
  return [prefix]
}
describe("MESSAGES", () => {
  it("keeps the same keys in every locale", () => {
    // Use the first catalog (English) as the baseline that all other locales must match.
    const [en, ...rest] = Object.values(MESSAGES)
    for (const locale of rest) {
      expect(shape(locale)).toEqual(shape(en))
    }
  })
})
