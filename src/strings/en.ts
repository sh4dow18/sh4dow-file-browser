// English catalog: source of truth for message keys and value kinds; `Messages`
// widens its literals so translations stay type-checked against the same shape.
export const en = {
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
    files: "Open / close project",
    refresh: "Refresh",
    close: "Close panel",
    save: "Save file",
    cancel: "Cancel edit",
    language: "Switch to Spanish",
    help: "Show help",
    open: "Sh4dow File Browser: open",
  },
}
