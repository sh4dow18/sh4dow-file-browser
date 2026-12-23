import { createSignal } from "solid-js"
import { MESSAGES } from "../strings"
import type { Controller } from "../types/controller"
import type { Locale, Messages } from "../types/strings"
// Active panel instance publishes its controller here for the host keymap layer to read.
export const [controller, setController] = createSignal<Controller>()
// Locale signal starts in English; each mounted panel syncs it from persisted storage.
export const [language, setLanguage] = createSignal<Locale>("en")
// Translate through the active locale inside reactive expressions.
export const tr = (): Messages => MESSAGES[language()]
// Format counts with the active locale so separators match the chosen language.
export const formatCount = (value: number): string => new Intl.NumberFormat(language()).format(value)
// Session the user explicitly closed; auto-open skips it until another session opens.
let dismissedSession: string | undefined
// Remember a dismissed session so auto-open does not immediately reopen the panel.
export const dismissSession = (sessionID: string): void => {
  dismissedSession = sessionID
}
// Whether auto-open should skip this session.
export const isDismissed = (sessionID: string): boolean => sessionID === dismissedSession
// Clear any prior dismissal so auto-open and the leader shortcut both work again.
export const clearDismissed = (): void => {
  dismissedSession = undefined
}
