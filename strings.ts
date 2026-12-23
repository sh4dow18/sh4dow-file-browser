// Supported UI locales, keyed by the language value persisted in storage.
export type Locale = "en" | "es"

// Widen turns literal strings into `string` while preserving function signatures
// and recursing into nested groups, so each locale can supply any translation
// that keeps the English catalog shape.
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => R
    : { [K in keyof T]: Widen<T[K]> }

// Shape every locale catalog must satisfy, derived from the English catalog.
export type Messages = Widen<typeof en>
// Keys accepted by error lookups: operation ids used at call sites plus the `default` fallback.
export type ErrorKey = keyof Messages["errors"]

// English catalog: source of truth for message keys and value kinds; `Messages`
// widens its literals so translations stay type-checked against the same shape.
const en = {
  // Panel header and primary actions: project open/close, panel close and language toggle.
  session: "Session",
  openProject: "(f) Open Project",
  closeProject: "(f) Close Project",
  closePanel: "(q) Close Panel",
  language: "(t) Change Language",
  // Contextual key hints rendered in the panel footer for the selected row.
  hint: {
    save: "(Ctrl + S) Save File",
    edit: "(e) Edit File",
    openVideo: "(o) Open Video",
    openFile: "(o) Open File",
    openImage: "(o) Open Image",
    markdownPreview: "(m) Preview Markdown",
    markdownCode: "(m) Markdown Code",
  },
  // Preview pane notes; function entries keep sentence word order inside each locale.
  preview: {
    noFiles: "no files",
    image: "image",
    video: "video",
    binary: "binary",
    partial: "partial view",
    firstLines: (shown: string, total: string): string => `first ${shown} of ${total} lines`,
    lines: (total: string): string => `${total} lines`,
    openExternal: "Open with system app",
    cannotView: "Can't be displayed here.",
    cannotViewAudio: "Can't be displayed here with audio.",
    binaryFile: "Can't be displayed: binary file",
  },
  // Error texts keyed by operation id; `default` covers unexpected failures.
  errors: {
    default: "Something went wrong.",
    "File.save": "The file could not be saved.",
    "File.read": "The file could not be read.",
    "File.tooLarge": "The file is too large to edit here.",
    "Preview.load": "The file could not be read.",
    "Tree.walk": "The folder could not be read.",
    "External.open": "The file could not be opened with the system app.",
    "Session.open": "The panel could not be opened.",
    "Layout.toggle": "The panel could not be updated.",
    "Language.toggle": "The language could not be saved.",
  },
  // Help dialog heading.
  help: {
    title: "Keyboard shortcuts",
  },
  // MCP server status labels shown next to each server entry.
  mcp: {
    connected: "connected",
    error: "error",
  },
  // Status banner shown after a successful file save.
  status: {
    saved: "Saved",
  },
  // Keymap command labels surfaced in the command palette and help list.
  commands: {
    down: "Next file",
    up: "Previous file",
    enter: "Open / collapse",
    left: "Collapse / go up",
    scrollLeft: "Scroll list left",
    scrollRight: "Scroll list right",
    previewLeft: "Preview: scroll left",
    previewRight: "Preview: scroll right",
    previewUp: "Preview: scroll up",
    previewDown: "Preview: scroll down",
    edit: "Edit file",
    markdown: "Toggle rendered markdown",
    openExternal: "Open with system app",
    files: "Show / hide files",
    refresh: "Refresh",
    close: "Close panel",
    save: "Save file",
    cancel: "Cancel edit",
    language: "Switch to Spanish",
    help: "Show help",
    open: "Sh4dow File Browser: open",
  },
}

// Spanish catalog: `Messages` guarantees it mirrors every key and signature of `en`.
const es: Messages = {
  // Panel header and primary actions: project open/close, panel close and language toggle.
  session: "Sesión",
  openProject: "(f) Abrir Proyecto",
  closeProject: "(f) Cerrar Proyecto",
  closePanel: "(q) Cerrar Panel",
  language: "(t) Cambiar Lenguaje",
  // Contextual key hints rendered in the panel footer for the selected row.
  hint: {
    save: "(Ctrl + S) Guardar Archivo",
    edit: "(e) Editar Archivo",
    openVideo: "(o) Abrir Video",
    openFile: "(o) Abrir Archivo",
    openImage: "(o) Abrir Imagen",
    markdownPreview: "(m) Preview Markdown",
    markdownCode: "(m) Código Markdown",
  },
  // Preview pane notes; function entries keep sentence word order inside each locale.
  preview: {
    noFiles: "sin archivos",
    image: "imagen",
    video: "video",
    binary: "binario",
    partial: "vista parcial",
    firstLines: (shown: string, total: string): string => `primeras ${shown} de ${total} líneas`,
    lines: (total: string): string => `${total} líneas`,
    openExternal: "Abrir con la app del sistema",
    cannotView: "No se puede visualizar aquí.",
    cannotViewAudio: "No se puede visualizar aquí con audio.",
    binaryFile: "No se puede visualizar: archivo binario",
  },
  // Error texts keyed by operation id; `default` covers unexpected failures.
  errors: {
    default: "Ocurrió un error inesperado.",
    "File.save": "No se pudo guardar el archivo.",
    "File.read": "No se pudo leer el archivo.",
    "File.tooLarge": "El archivo es demasiado grande para editarlo aquí.",
    "Preview.load": "No se pudo leer el archivo.",
    "Tree.walk": "No se pudo leer la carpeta.",
    "External.open": "No se pudo abrir el archivo con la app del sistema.",
    "Session.open": "No se pudo abrir el panel.",
    "Layout.toggle": "No se pudo actualizar el panel.",
    "Language.toggle": "No se pudo guardar el idioma.",
  },
  // Help dialog heading.
  help: {
    title: "Atajos de teclado",
  },
  // MCP server status labels shown next to each server entry.
  mcp: {
    connected: "conectado",
    error: "error",
  },
  // Status banner shown after a successful file save.
  status: {
    saved: "Guardado",
  },
  // Keymap command labels surfaced in the command palette and help list.
  commands: {
    down: "Siguiente archivo",
    up: "Archivo anterior",
    enter: "Abrir / colapsar",
    left: "Colapsar / subir",
    scrollLeft: "Scroll horizontal a la izquierda",
    scrollRight: "Scroll horizontal a la derecha",
    previewLeft: "Preview: scroll a la izquierda",
    previewRight: "Preview: scroll a la derecha",
    previewUp: "Preview: scroll arriba",
    previewDown: "Preview: scroll abajo",
    edit: "Editar archivo",
    markdown: "Alternar markdown renderizado",
    openExternal: "Abrir con la app del sistema",
    files: "Mostrar / ocultar archivos",
    refresh: "Refrescar",
    close: "Cerrar panel",
    save: "Guardar archivo",
    cancel: "Cancelar edición",
    language: "Cambiar a inglés",
    help: "Mostrar ayuda",
    open: "Sh4dow File Browser: abrir",
  },
}

// Locale lookup table indexed by the persisted language code.
export const MESSAGES: Record<Locale, Messages> = {
  en,
  es,
}
