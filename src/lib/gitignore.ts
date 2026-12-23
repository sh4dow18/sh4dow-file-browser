// Collect plain ignored names from a .gitignore body.
export const parseGitignore = (text: string): Set<string> => {
  const names = new Set<string>()
  // Split on LF only; trim handles any CR left from CRLF line endings.
  for (const rawLine of text.split("\n")) {
    // Trim whitespace and trailing slashes so "dist/" still matches the directory name.
    const name = rawLine.trim().replace(/\/+$/, "")
    // Skip blanks, comments, negations, path patterns and globs: the tree only filters plain names.
    if (!name || name.startsWith("#") || name.startsWith("!") || name.includes("/") || name.includes("*")) {
      continue
    }
    names.add(name)
  }
  return names
}
