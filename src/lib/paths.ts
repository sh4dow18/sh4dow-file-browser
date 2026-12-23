import path from "node:path"
import { filetypesByExtension } from "../constants/languages"
// Extension without the leading dot, lowercased so lookups stay case-insensitive.
export const extOf = (name: string): string => path.extname(name).slice(1).toLowerCase()
// Path helpers used by the tree rows and the project header.
export const baseName = (target: string): string => path.basename(target)
export const parentOf = (target: string): string => path.dirname(target)
// Unknown extensions fall back to plain text so preview never requests a missing grammar.
export const filetypeFor = (name: string): string => filetypesByExtension[extOf(name)] ?? "text"
// Clamp between zero and the last valid index; empty lists collapse to zero to keep selections valid.
export const clampIndex = (index: number, total: number): number => Math.max(0, Math.min(index, total - 1))
