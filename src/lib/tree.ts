import path from "node:path"
import type { TreeEntry, TreeRow } from "../types/tree"
// Flatten cached directory listings into the visible rows for the current expansion state.
export const flattenTree = (
  root: string,
  dirs: Record<string, TreeEntry[]>,
  expanded: ReadonlySet<string>,
): TreeRow[] => {
  const rows: TreeRow[] = []
  // Depth-first walk appends rows in the exact order they appear on screen.
  walkTree(root, 0, [], dirs, expanded, rows)
  return rows
}
// Recursive walk shared by flattenTree; parentGuides carries connector state for the current depth.
function walkTree(
  dir: string,
  depth: number,
  parentGuides: boolean[],
  dirs: Record<string, TreeEntry[]>,
  expanded: ReadonlySet<string>,
  rows: TreeRow[],
): void {
  const entries = dirs[dir] ?? []
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    // Skip holes in the list so one missing entry cannot break rendering.
    if (!entry) {
      continue
    }
    const target = path.join(dir, entry.name)
    rows.push({
      path: target,
      name: entry.name,
      depth,
      dir: entry.dir,
      guides: parentGuides,
    })
    // Recurse only into expanded directories; add the sibling flag for the next guide column.
    if (entry.dir && expanded.has(target)) {
      walkTree(target, depth + 1, [...parentGuides, i < entries.length - 1], dirs, expanded, rows)
    }
  }
}
