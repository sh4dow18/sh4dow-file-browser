import { closeSync, fstatSync, openSync, readSync } from "node:fs"
import type { ClippedText, HeadText } from "../types/preview"
// Clip a text block to a visible window of lines and columns.
export const clipLines = (text: string, maxLines: number, maxCols: number): ClippedText => {
  // Split on both line endings so Windows files clip the same way as Unix ones.
  const allLines = text.split(/\r?\n/)
  // Keep only the visible window and mark clipped rows with an ellipsis.
  const visibleLines = allLines
    .slice(0, maxLines)
    .map((line) => (line.length > maxCols ? `${line.slice(0, maxCols)}…` : line))
  return {
    text: visibleLines.join("\n"),
    // Report the original line count so callers can render truncation state.
    total: allLines.length,
  }
}
// NUL bytes are the cheap heuristic for binary content that must not render as text.
export const isBinaryText = (text: string): boolean => text.includes("\0")
// Read a bounded head of a file as UTF-8 text.
export const readHead = (filePath: string, limitBytes: number): HeadText => {
  const descriptor = openSync(filePath, "r")
  try {
    // Read at most limitBytes from the start to bound preview memory use.
    const size = fstatSync(descriptor).size
    const length = Math.min(size, limitBytes)
    const buffer = Buffer.alloc(length)
    // A read can return fewer bytes than requested; decode only the slice that was filled.
    const bytesRead = readSync(descriptor, buffer, 0, length, 0)
    return {
      // UTF-8 decode the byte slice so multibyte characters at the cutoff stay intact.
      text: buffer.subarray(0, bytesRead).toString("utf8"),
      // Report whether the file continues past the requested head window.
      truncated: size > limitBytes,
    }
  } finally {
    // Always close the descriptor, including when stat or read throws.
    closeSync(descriptor)
  }
}
