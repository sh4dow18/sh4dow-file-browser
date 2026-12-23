import type { en } from "../strings/en"
// Supported UI locales, keyed by the language value persisted in storage.
export type Locale = "en" | "es"
// Widen turns literal strings into `string` while preserving function signatures
// and recursing into nested groups, so each locale can supply any translation
// that keeps the English catalog shape.
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => R
    : { [K in keyof T]: Widen<T[K]> }
// Shape every locale catalog must satisfy, derived from the English catalog.
export type Messages = Widen<typeof en>
// Keys accepted by error lookups: operation ids used at call sites plus the `default` fallback.
export type ErrorKey = keyof Messages["errors"]
