// Minimal sync result used to branch on success without exceptions.
export type Result<T> = { ok: true; value: T } | { ok: false }
