import { readdirSync } from "node:fs"
import type { Result } from "../types/logging"
import type { TreeEntry } from "../types/tree"
import { handleAsync } from "./logging"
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
