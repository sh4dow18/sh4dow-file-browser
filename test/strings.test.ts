import { describe, expect, it } from "vitest"
import { MESSAGES } from "../strings"

const shape = (value: unknown, prefix = ""): string[] => {
  if (typeof value === "object" && value !== null) {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => shape(child, `${prefix}${key}.`))
  }
  return [prefix]
}

describe("MESSAGES", () => {
  it("keeps the same keys in every locale", () => {
    const [en, ...rest] = Object.values(MESSAGES)
    for (const locale of rest) {
      expect(shape(locale)).toEqual(shape(en))
    }
  })
})
