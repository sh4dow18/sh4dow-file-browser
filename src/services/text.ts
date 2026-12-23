import { readFileSync, statSync, writeFileSync } from "node:fs"
import type { Result } from "../types/logging"
import type { LimitedText } from "../types/preview"
import { handleAsync } from "./logging"
// Read a full text file only when it fits under the editor limit.
export const readTextLimited = (filePath: string, limitBytes: number): Result<LimitedText> =>
  handleAsync(() => {
    // Check the size before reading so oversized files are never loaded into memory.
    if (statSync(filePath).size > limitBytes) {
      return {
        text: "",
        tooLarge: true,
      }
    }
    return {
      text: readFileSync(filePath, "utf8"),
      tooLarge: false,
    }
  }, "File.read")
// Persist the editor buffer back to disk as UTF-8.
export const saveText = (filePath: string, text: string): Result<void> =>
  handleAsync(() => {
    // Plain UTF-8 write keeps saved content identical to the editor buffer.
    writeFileSync(filePath, text)
  }, "File.save")
