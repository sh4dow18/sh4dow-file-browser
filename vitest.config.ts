import { defineConfig } from "vitest/config"
// Run the unit suites under test/ with the default node environment.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
})
