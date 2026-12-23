import type { Locale, Messages } from "../types/strings"
import { en } from "./en"
import { es } from "./es"
// Locale lookup table indexed by the persisted language code.
export const MESSAGES: Record<Locale, Messages> = {
  en,
  es,
}
