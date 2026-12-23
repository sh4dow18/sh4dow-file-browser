// One directory entry as returned by the fs listing.
export type TreeEntry = {
  name: string
  dir: boolean
}
// Flattened row rendered by the tree, with depth and guide columns.
export type TreeRow = {
  path: string
  name: string
  depth: number
  dir: boolean
  guides: boolean[]
}
// Local alias used by predicates and mouse handlers that receive a tree row.
export type Row = TreeRow
