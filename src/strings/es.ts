import type { Messages } from "../types/strings"
// Spanish catalog: `Messages` guarantees it mirrors every key and signature of `en`.
export const es: Messages = {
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
    files: "Abrir / cerrar proyecto",
    refresh: "Refrescar",
    close: "Cerrar panel",
    save: "Guardar archivo",
    cancel: "Cancelar edición",
    language: "Cambiar a inglés",
    help: "Mostrar ayuda",
    open: "Sh4dow File Browser: abrir",
  },
}
