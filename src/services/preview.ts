import { statSync } from "node:fs"
import { readHead } from "../lib/text"
import type { Result } from "../types/logging"
import type { PreviewSource } from "../types/preview"
import { handleAsync } from "./logging"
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
