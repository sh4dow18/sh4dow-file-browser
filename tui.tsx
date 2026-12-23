/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { KeymapCommand, PanelInput } from "@opencode/plugin/tui/context"
import {
  type NativeResourceOwner,
  type ScrollBoxRenderable,
  SyntaxStyle,
  TextAttributes,
  type TextareaRenderable,
  type ThemeTokenStyle,
} from "@opentui/core"
import type { JSX } from "@opentui/solid"
import { createEffect, createMemo, createSignal, For, Index, on, onCleanup, Show } from "solid-js"
import {
  listEntries,
  loadPreview,
  openPath,
  type PreviewSource,
  readGitBranch,
  readGitignore,
  readTextLimited,
  saveText,
} from "./files"
import {
  EXTERNAL_EXTS,
  EXTS,
  FILE_ICON,
  FOLDER_ICON,
  FOLDER_OPEN_ICON,
  iconFor,
  MARKDOWN_EXTS,
  PHOTO_EXTS,
  VIDEO_EXTS,
} from "./filetypes"
import {
  baseName,
  clampIndex,
  clipLines,
  extOf,
  filetypeFor,
  flattenTree,
  isBinaryText,
  parentOf,
  type TreeEntry,
  type TreeRow,
} from "./lib"
import { handleAsync, logError } from "./logging"
import { type ErrorKey, type Locale, MESSAGES, type Messages } from "./strings"
import { PANE_BG, scrollProps } from "./syntax"
// ── Types ──
// Local alias used by predicates and mouse handlers that receive a tree row.
type Row = TreeRow
// Registered keymap controller published by the mounted panel.
interface Controller {
  enabled: () => boolean
  keys: () => KeymapCommand[]
}
// Banner state for errors and save confirmations; keys map to centralized strings.
type Status = {
  key: ErrorKey | "saved"
  tone: "error" | "success"
}
// Memory-stored panel layout; the open state lives only for the current session.
type LayoutMemory = {
  open: boolean
}
// Persisted language choice so the next panel opens in the same locale.
type LanguageMemory = {
  locale: Locale
}
// Open editor buffer; a null signal value means the preview view is active.
type EditorBuffer = {
  path: string
  text: string
}
// Scroll delta accepted by ScrollBox.scrollBy.
type ScrollDelta = {
  x: number
  y: number
}
// Props of the file-type glyph.
type TypeIconProps = {
  path: string
  color: string
}
// Props of the panel mounted in the session.panel slot.
type SessionSidebarProps = {
  context: Plugin.Context
  panel: PanelInput
}
// ── Constants ──
// Route name shared by the slot filter, panel open calls and keymap command ids.
const ROUTE = "sh4dow-file-browser"
// Retry cadence used while waiting for the router to land on the target session.
const OPEN_RETRY_MS = 100
// Cap attempts so a missing session cannot leave a polling timer behind forever.
const OPEN_MAX_ATTEMPTS = 60
// Vendored and generated directories never worth showing; .gitignore adds root-specific entries.
const IGNORED = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  ".cache",
  ".next",
  ".turbo",
  ".svelte-kit",
  "target",
  "vendor",
  "__pycache__",
  ".venv",
])
// Preview budgets keep reads and rendered text bounded even for huge files.
const PREVIEW_LINES = 500
const PREVIEW_COLS = 400
const PREVIEW_BYTES = 256 * 1024
// Cap cached preview payloads so navigating large trees does not grow memory without bound.
const PREVIEW_CACHE_MAX = 200
// Edit guard prevents loading multi-megabyte files into the textarea.
const EDIT_LIMIT_BYTES = 2 * 1024 * 1024
// Horizontal scroll commands step by this many columns per keypress.
const SCROLL_STEP = 4
// ── Module state ──
// Active panel instance publishes its controller here for the host keymap layer to read.
const [controller, setController] = createSignal<Controller>()
// Locale signal starts in English; each mounted panel syncs it from persisted storage.
const [language, setLanguage] = createSignal<Locale>("en")
// Translate through the active locale inside reactive expressions.
const tr = (): Messages => MESSAGES[language()]
// Format counts with the active locale so separators match the chosen language.
const formatCount = (value: number): string => new Intl.NumberFormat(language()).format(value)
// Session the user explicitly closed; auto-open skips it until another session opens.
let dismissedSession: string | undefined
// ── Syntax style ──
// Build the syntax highlighting style from host theme tokens and register it with the native owner.
const createSyntaxStyle = (theme: Plugin.Context["theme"], owner: NativeResourceOwner): SyntaxStyle => {
  // Helper keeps the scope table compact while attaching optional bold/italic styling.
  const rule = (
    scope: string[],
    foreground: string,
    extra: Omit<ThemeTokenStyle["style"], "foreground" | "background"> = {},
  ): ThemeTokenStyle => ({
    scope,
    style: {
      foreground,
      ...extra,
    },
  })
  // Pull theme slices into locals so the rule table below reads as one compact palette.
  const syntax = theme.syntax
  const markdown = theme.markdown
  const feedback = theme.text.feedback
  // Map tree-sitter scopes to host tokens; each rule mirrors the editor's semantic colors.
  const rules = [
    rule(["default"], theme.text.base),
    rule(["comment", "comment.documentation"], syntax.comment, { italic: true }),
    rule(["string", "symbol", "character", "character.special"], syntax.string),
    rule(["number", "boolean", "constant", "float"], syntax.number),
    rule(["keyword", "keyword.return", "keyword.conditional", "keyword.repeat", "keyword.coroutine"], syntax.keyword, {
      italic: true,
    }),
    rule(["keyword.type"], syntax.type, { bold: true, italic: true }),
    rule(["keyword.function", "function.method", "function", "constructor"], syntax.function),
    rule(["keyword.import", "string.escape", "string.regexp", "tag.attribute", "keyword.export"], syntax.keyword),
    rule(["operator", "keyword.operator", "punctuation.delimiter"], syntax.operator),
    rule(["variable", "variable.parameter", "property", "parameter", "field"], syntax.variable),
    rule(["variable.member", "function.method.call", "function.call"], syntax.function),
    rule(["type", "module", "class", "namespace"], syntax.type),
    rule(["punctuation", "punctuation.bracket"], syntax.punctuation),
    rule(
      ["variable.builtin", "type.builtin", "function.builtin", "constant.builtin", "variable.super", "tag"],
      feedback.error.base,
    ),
    rule(["attribute", "annotation"], feedback.warning.base),
    rule(["comment.error"], feedback.error.base, { bold: true, italic: true }),
    rule(["comment.warning"], feedback.warning.base, { bold: true, italic: true }),
    rule(["comment.todo", "comment.note"], feedback.info.base, { bold: true, italic: true }),
    rule(["error"], feedback.error.base, { bold: true }),
    // Markdown headings and inline markup reuse the dedicated markdown tokens.
    rule(
      [
        "markup.heading",
        "markup.heading.1",
        "markup.heading.2",
        "markup.heading.3",
        "markup.heading.4",
        "markup.heading.5",
        "markup.heading.6",
      ],
      markdown.heading,
      { bold: true },
    ),
    rule(["markup.bold", "markup.strong"], markdown.strong, { bold: true }),
    rule(["markup.italic"], markdown.emphasis, { italic: true }),
    rule(["markup.quote"], markdown.blockQuote, { italic: true }),
    rule(["markup.raw", "markup.raw.block"], markdown.code),
    rule(["markup.link", "markup.link.url", "string.special.url"], markdown.link, { underline: true }),
    rule(["markup.list"], markdown.listItem),
    rule(["debug"], theme.text.muted),
  ]
  return SyntaxStyle.fromTheme(rules, owner)
}
// ── Components ──
// Render the file-type glyph for a path using the shared extension table.
function TypeIcon(props: TypeIconProps): JSX.Element {
  return (
    <text fg={props.color} wrapMode="none">
      {EXTS[extOf(props.path)]?.icon ?? FILE_ICON}
    </text>
  )
}
// File browser panel mounted in the host session.panel slot.
function SessionSidebar(props: SessionSidebarProps): JSX.Element {
  // ── Theme & syntax ──
  // Host services are stable values; keep props untouched and read props.* at use sites.
  const context = props.context
  const theme = context.theme
  // Build the syntax style once per mounted panel from the host theme.
  const syntax = createSyntaxStyle(theme, context.renderer.nativeScene)
  // ── State ──
  // Transient banner under the header for errors and save confirmations.
  const [status, setStatus] = createSignal<Status>()
  // Memory storage keeps panel open state for this session only; the project starts closed.
  const [layout, updateLayout] = context.storage.memory<LayoutMemory>("layout", {
    initial: { open: false },
  })
  // Language lives in persistent storage so the next panel opens in the same locale.
  const [storedLanguage, updateLanguage] = context.storage.store<LanguageMemory>("language", {
    initial: { locale: "en" },
  })
  // Tree expansion and per-directory listings are cached for the current root.
  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const [dirs, setDirs] = createSignal<Record<string, TreeEntry[]>>({})
  const [gitignored, setGitignored] = createSignal<Set<string>>(new Set())
  // Selected row index; clamped whenever the visible row list changes.
  const [index, setIndex] = createSignal(0)
  // Open editor buffer; null means the preview view is active.
  const [editing, setEditing] = createSignal<EditorBuffer | null>(null)
  // Raw-source toggle for markdown files; reset when the selection moves to another path.
  const [markdownPreview, setMarkdownPreview] = createSignal(false)
  // Bounded preview cache avoids rereading unchanged files while moving through rows.
  const previewCache = new Map<string, PreviewSource>()
  // Renderable refs stay in plain variables because they never trigger rendering.
  let editorRef: TextareaRenderable | undefined
  let listScrollRef: ScrollBoxRenderable | undefined
  let previewScrollRef: ScrollBoxRenderable | undefined
  // ── Derived ──
  // Memory layout flag exposed as a readable accessor for JSX and handlers.
  const projectOpen = (): boolean => layout.open
  // Resolve the current session title and location from host data; both stay reactive.
  const session = () => context.data.session.get(props.panel.sessionID)
  // Fall back to the default location while the session is still loading.
  const location = () => session()?.location ?? context.data.location.default()
  // Root directory shown by the tree and project header.
  const root = (): string => location().directory
  // Current branch of the project root; empty outside a git repository.
  const branch = createMemo(() => readGitBranch(root()))
  // Flatten cached directory listings into the visible rows for the current expansion state.
  const rows = createMemo(() => flattenTree(root(), dirs(), expanded()))
  // Clamp the selected index at read time so stale indexes never point outside the list.
  const selected = () => rows()[clampIndex(index(), rows().length)]
  // Predicates classify the selected row before previewing or offering actions.
  const isImage = (row: Row | undefined): boolean => !!row && !row.dir && PHOTO_EXTS.has(extOf(row.name))
  const isVideo = (row: Row | undefined): boolean => !!row && !row.dir && VIDEO_EXTS.has(extOf(row.name))
  const isExternal = (row: Row | undefined): boolean => !!row && !row.dir && EXTERNAL_EXTS.has(extOf(row.name))
  const isMarkdown = (row: Row | undefined): boolean => !!row && !row.dir && MARKDOWN_EXTS.has(extOf(row.name))
  // Memoized flags avoid repeating extension checks across the JSX tree.
  const selectedImage = createMemo(() => isImage(selected()))
  const selectedVideo = createMemo(() => isVideo(selected()))
  const selectedExternal = createMemo(() => isExternal(selected()))
  const markdownMode = createMemo(() => markdownPreview() && isMarkdown(selected()))
  // Build the preview view model for the selected row; this also fills the preview cache.
  const preview = createMemo(() => {
    const row = selected()
    // Empty tree state shows the localized "no files" note.
    if (!row) {
      return { text: "", note: tr().preview.noFiles, binary: false }
    }
    // Directories never have content to preview.
    if (row.dir) {
      return { text: "", note: "", binary: false }
    }
    // Media and host-owned files get a short note instead of a text read.
    if (isImage(row)) {
      return { text: "", note: tr().preview.image, binary: true }
    }
    if (isVideo(row)) {
      return { text: "", note: tr().preview.video, binary: true }
    }
    if (isExternal(row)) {
      return { text: "", note: extOf(row.name), binary: true }
    }
    // Read with size limits; failures collapse into the localized load note.
    const loaded = loadPreview(row.path, PREVIEW_BYTES)
    if (!loaded.ok) {
      return { text: "", note: tr().errors["Preview.load"], binary: false }
    }
    // Reuse the cached payload unless the file mtime changed.
    let source = previewCache.get(row.path)
    if (!source || source.mtime !== loaded.value.mtime) {
      source = loaded.value
      // Clear the cache when it grows past the cap to bound memory.
      if (previewCache.size > PREVIEW_CACHE_MAX) {
        previewCache.clear()
      }
      previewCache.set(row.path, source)
    }
    // Binary-looking text never reaches the code viewer.
    if (isBinaryText(source.text)) {
      return { text: "", note: tr().preview.binary, binary: true }
    }
    // Clip huge files to the rendering budget and explain why the note changed.
    const clipped = clipLines(source.text, PREVIEW_LINES, PREVIEW_COLS)
    return {
      text: clipped.text,
      note: source.truncated
        ? tr().preview.partial
        : clipped.total > PREVIEW_LINES
          ? tr().preview.firstLines(formatCount(PREVIEW_LINES), formatCount(clipped.total))
          : tr().preview.lines(formatCount(clipped.total)),
      binary: false,
    }
  })
  // Editable only when a regular, non-binary file is selected.
  const canEdit = (): boolean => {
    const row = selected()
    return !!row && !row.dir && !preview().binary
  }
  // Width needed for horizontal scrolling: longest preview line, minimum one column.
  const previewWidth = createMemo(() => {
    let max = 1
    for (const line of preview().text.split("\n")) max = Math.max(max, line.length)
    return max
  })
  // Width needed for the tree: indent guides plus glyph/name columns, minimum one.
  const listWidth = createMemo(() => {
    let max = 1
    for (const row of rows()) max = Math.max(max, 6 + row.depth * 2 + row.name.length)
    return max
  })
  // MCP server statuses shown in the footer; missing server lists render as empty.
  const mcpList = createMemo(() => context.data.location.mcp.server.list(location()) ?? [])
  // Context hint shown in the project header; edit mode replaces all other hints.
  const hint = createMemo(() => {
    if (editing()) {
      return tr().hint.save
    }
    // Priority: edit hint first, then media/external open, then plain selection.
    const base = canEdit()
      ? tr().hint.edit
      : selectedVideo()
        ? tr().hint.openVideo
        : selectedExternal()
          ? tr().hint.openFile
          : selectedImage()
            ? tr().hint.openImage
            : ""
    // Markdown files append a hint for the m shortcut.
    const markdown = isMarkdown(selected()) ? (markdownMode() ? tr().hint.markdownCode : tr().hint.markdownPreview) : ""
    return [base, markdown].filter(Boolean).join(" · ")
  })
  // Map status keys to localized text; saved uses its own success string.
  const statusText = (value: Status): string => (value.key === "saved" ? tr().status.saved : tr().errors[value.key])
  // ── Handlers ──
  // Error banner helper keeps the status key/tone shape consistent.
  const reportError = (key: ErrorKey): void => {
    setStatus({
      key,
      tone: "error",
    })
  }
  // Saved banner helper separates success feedback from errors.
  const reportSaved = (): void => {
    setStatus({
      key: "saved",
      tone: "success",
    })
  }
  // Hide the banner without touching other state.
  const clearStatus = (): void => setStatus(undefined)
  // Flip between English and Spanish, persisting the locale and surfacing storage errors.
  const toggleLanguage = (): void => {
    const next: Locale = language() === "en" ? "es" : "en"
    // Persist through the host storage wrapper so failures become banner errors.
    const result = handleAsync(
      () =>
        updateLanguage((draft) => {
          draft.locale = next
        }),
      "Language.toggle",
    )
    // Clear any previous error only when the async storage write succeeds.
    void result.then((saved) => {
      if (saved.ok) {
        clearStatus()
      } else {
        reportError("Language.toggle")
      }
    })
  }
  // Load a directory once and cache its entries; ignored names come from defaults plus .gitignore.
  const loadDir = (dir: string): void => {
    if (dirs()[dir]) {
      return
    }
    // Combine built-in ignores with per-root gitignore patterns.
    const ignored = new Set([...IGNORED, ...gitignored()])
    const result = listEntries(dir, ignored)
    // Surface failures in the banner rather than breaking the tree.
    if (!result.ok) {
      reportError("Tree.walk")
      return
    }
    // Merge the new listing without dropping already loaded directories.
    setDirs((prev) => ({ ...prev, [dir]: result.value }))
  }
  // Move selection by delta while keeping it inside the current row list.
  const move = (delta: number): void => {
    const total = rows().length
    if (!total) {
      return
    }
    setIndex((current) => Math.max(0, Math.min(total - 1, current + delta)))
  }
  // Enter expands or collapses a directory and lazily loads its children when opening.
  const activate = (): void => {
    const row = selected()
    if (!row) {
      return
    }
    if (row.dir) {
      setExpanded((prev) => {
        const next = new Set(prev)
        // Toggle membership on a copy so the signal sees a fresh Set.
        if (next.has(row.path)) {
          next.delete(row.path)
        } else {
          next.add(row.path)
        }
        return next
      })
      loadDir(row.path)
    }
  }
  // Left escape path: collapse an open directory, otherwise jump to its parent row.
  const collapse = (): void => {
    const row = selected()
    if (!row) {
      return
    }
    // An expanded directory collapses in place first.
    if (row.dir && expanded().has(row.path)) {
      setExpanded((prev) => {
        const next = new Set(prev)
        next.delete(row.path)
        return next
      })
      return
    }
    // Collapsed directories and files move selection up to the parent directory when listed.
    const parent = parentOf(row.path)
    if (parent === root()) {
      return
    }
    const target = rows().findIndex((item) => item.path === parent)
    if (target >= 0) {
      setIndex(target)
    }
  }
  // Toggle the project view, persist the layout flag and focus the panel on success.
  const toggleProject = (): void => {
    const opening = !projectOpen()
    // Layout storage is synchronous in memory; failed updates stay in the banner.
    if (
      !handleAsync(
        () =>
          updateLayout((draft) => {
            draft.open = opening
          }),
        "Layout.toggle",
      ).ok
    ) {
      reportError("Layout.toggle")
      return
    }
    props.panel.focus()
    // Opening the tree needs the root listing loaded.
    if (opening) {
      loadDir(root())
    }
  }
  // Clear the status banner and drop cached listings so the tree reloads from disk.
  const refresh = (): void => {
    clearStatus()
    setDirs({})
    loadDir(root())
  }
  // Open the selected text file in the editor; skip dirs, images, binary and oversized files.
  const startEdit = (): void => {
    const row = selected()
    if (!row || row.dir || isImage(row)) {
      return
    }
    const result = readTextLimited(row.path, EDIT_LIMIT_BYTES)
    if (!result.ok) {
      reportError("File.read")
      return
    }
    if (result.value.tooLarge) {
      reportError("File.tooLarge")
      return
    }
    // Binary contents cannot be edited safely, so ignore the request silently.
    if (isBinaryText(result.value.text)) {
      return
    }
    setEditing({
      path: row.path,
      text: result.value.text,
    })
  }
  // Save the textarea contents back to the edited path and return focus to the panel.
  const saveEdit = (): void => {
    const file = editing()
    if (!file || !editorRef) {
      return
    }
    // Read the live textarea buffer; it is mounted while editing is set.
    const text = editorRef.plainText
    const result = saveText(file.path, text)
    if (!result.ok) {
      reportError("File.save")
      return
    }
    reportSaved()
    setEditing(null)
    props.panel.focus()
  }
  // Discard the editor buffer and return to preview mode.
  const cancelEdit = (): void => {
    setEditing(null)
    props.panel.focus()
  }
  // Hand the selected file to the host OS; openPath reports failures through the callback.
  const openExternally = (): void => {
    const row = selected()
    if (!row || row.dir) {
      return
    }
    const result = openPath(row.path, () => reportError("External.open"))
    if (!result.ok) {
      reportError("External.open")
    }
  }
  // Remember the dismissed session so auto-open does not immediately reopen the panel.
  const close = (): void => {
    dismissedSession = props.panel.sessionID
    props.panel.close()
  }
  // Build the keymap help dialog from the current command list.
  const showHelp = async (): Promise<void> => {
    const lines = commands()
      // Only commands with a visible binding belong in the help list.
      .filter((command) => command.bind)
      // Pad bindings so titles line up in the alert body.
      .map((command) => `${String(command.bind).padEnd(14)}${command.title ?? ""}`)
    const result = await handleAsync(
      () =>
        context.ui.dialog.alert({
          title: tr().help.title,
          message: lines.join("\n"),
        }),
      "Dialog.alert",
    )
    if (!result.ok) {
      reportError("default")
    }
    // Returning focus keeps key handling on the panel after the dialog closes.
    props.panel.focus()
  }
  // Any press inside the panel restores host focus to this panel.
  const focusPanel = (): void => props.panel.focus()
  // Clicking the project header toggles the project view unless an edit buffer is active.
  const handleHeaderMouseUp = (): void => {
    if (editing()) {
      return
    }
    toggleProject()
  }
  // Build a row click handler from the Index position and row accessor.
  // Guard editing first so row clicks do not steal focus from the textarea.
  const createRowMouseUpHandler = (position: number, row: () => Row): (() => void) => {
    return (): void => {
      if (editing()) {
        return
      }
      setIndex(position)
      props.panel.focus()
      // Directories open on click, matching the Enter key behavior.
      if (row().dir) {
        activate()
      }
    }
  }
  // Capture the list scrollbox instance so scroll commands can move it.
  const setListScrollRef = (element: ScrollBoxRenderable): void => {
    listScrollRef = element
  }
  // Capture the preview scrollbox instance so preview commands can move it.
  const setPreviewScrollRef = (element: ScrollBoxRenderable): void => {
    previewScrollRef = element
  }
  // Capture the textarea ref and focus it as soon as the edit view mounts.
  const setEditorRef = (element: TextareaRenderable): void => {
    editorRef = element
    element.focus()
  }
  // ── Commands ──
  // Build a KeymapCommand with the shared route prefix so every id stays namespaced.
  const cmd = (
    id: string,
    title: string,
    bind: string,
    run: () => void | Promise<void>,
    enabled?: () => boolean,
  ): KeymapCommand => ({
    id: `${ROUTE}.${id}`,
    title,
    bind,
    run,
    enabled,
  })
  // ScrollBox.scrollBy takes a delta object; wrap the pair for readability.
  const scrollDelta = (x: number, y: number): ScrollDelta => ({
    x,
    y,
  })
  // Scroll the file tree horizontally from the keyboard.
  const scrollListBy = (deltaX: number, deltaY: number): void => {
    listScrollRef?.scrollBy(scrollDelta(deltaX, deltaY))
  }
  // Scroll the preview pane from the keyboard.
  const scrollPreviewBy = (deltaX: number, deltaY: number): void => {
    previewScrollRef?.scrollBy(scrollDelta(deltaX, deltaY))
  }
  // Toggle rendered markdown versus raw source.
  const toggleMarkdownPreview = (): void => {
    setMarkdownPreview((value) => !value)
  }
  // Markdown toggle is enabled only for markdown files.
  const canPreviewMarkdown = (): boolean => isMarkdown(selected())
  // External open is enabled for images, videos and host-owned extensions.
  const canOpenExternally = (): boolean => Boolean(selectedImage() || selectedVideo() || selectedExternal())
  // Panel keymap commands; titles and binds are localized and ids stay stable for the host.
  const commands = createMemo<KeymapCommand[]>(() => [
    // Navigation keys mirror vim-style j/k and arrows.
    cmd("down", tr().commands.down, "down,j", () => move(1)),
    cmd("up", tr().commands.up, "up,k", () => move(-1)),
    cmd("enter", tr().commands.enter, "enter,right,l", activate),
    cmd("left", tr().commands.left, "left,h", collapse),
    // Horizontal scrolling shifts the list and preview by SCROLL_STEP columns.
    cmd("scroll-x-left", tr().commands.scrollLeft, "shift+left", () => scrollListBy(-SCROLL_STEP, 0)),
    cmd("scroll-x-right", tr().commands.scrollRight, "shift+right", () => scrollListBy(SCROLL_STEP, 0)),
    cmd("preview-left", tr().commands.previewLeft, "alt+left", () => scrollPreviewBy(-SCROLL_STEP, 0)),
    cmd("preview-right", tr().commands.previewRight, "alt+right", () => scrollPreviewBy(SCROLL_STEP, 0)),
    cmd("preview-up", tr().commands.previewUp, "alt+up", () => scrollPreviewBy(0, -1)),
    cmd("preview-down", tr().commands.previewDown, "alt+down", () => scrollPreviewBy(0, 1)),
    // Editing is only enabled for regular text files.
    cmd("edit", tr().commands.edit, "e", startEdit, canEdit),
    // Markdown preview and external open are guarded by selection type.
    cmd("markdown", tr().commands.markdown, "m", toggleMarkdownPreview, canPreviewMarkdown),
    cmd("open-external", tr().commands.openExternal, "o", openExternally, canOpenExternally),
    // Panel-wide actions: project, language, help, refresh and close.
    cmd("files", tr().commands.files, "f", toggleProject),
    cmd("language", tr().commands.language, "t", toggleLanguage),
    cmd("help", tr().commands.help, "?", showHelp),
    cmd("refresh", tr().commands.refresh, "r", refresh),
    cmd("close", tr().commands.close, "q", close),
  ])
  // Saving and cancelling are active only while the editor buffer is open.
  const editCommands = createMemo<KeymapCommand[]>(() => [
    cmd("save", tr().commands.save, "ctrl+s", saveEdit),
    cmd("cancel", tr().commands.cancel, "escape", cancelEdit),
  ])
  // Controller publishes enabled state and active keymap; the host layer reads these on every key.
  const instance: Controller = {
    enabled: (): boolean => !!editing() || props.panel.focused,
    keys: (): KeymapCommand[] => (editing() ? editCommands() : commands()),
  }
  // ── Effects & cleanup ──
  // Keep the reactive locale signal in sync with the persisted language key.
  createEffect(
    on(
      () => storedLanguage.locale,
      (locale) => setLanguage(locale),
    ),
  )
  // Reset tree state whenever the host location root changes and preload its listing.
  createEffect(
    on(root, (dir) => {
      setDirs({})
      setExpanded(new Set<string>())
      setIndex(0)
      setGitignored(readGitignore(dir))
      loadDir(dir)
    }),
  )
  // Clamp the selection when rows shrink so the highlight never falls off the list.
  createEffect(() => {
    const total = rows().length
    if (total) {
      setIndex((current) => clampIndex(current, total))
    }
  })
  // Leave markdown raw mode when the selected row changes to a different path.
  createEffect(
    on(
      () => selected()?.path,
      () => setMarkdownPreview(false),
    ),
  )
  // Publish the mounted controller for the host keymap layer.
  createEffect(() => setController(instance))
  // Clear the controller on unmount only if this instance is still the active one.
  onCleanup(() => {
    if (controller() === instance) {
      setController(undefined)
    }
  })
  // Keep the selected row visible by scrolling the list when the index moves.
  createEffect(() => {
    const current = index()
    const scroll = listScrollRef
    if (!scroll) {
      return
    }
    // Scroll up when selection moved above the viewport.
    if (current < scroll.scrollTop) {
      scroll.scrollTo(current)
    } else if (current + 1 > scroll.scrollTop + scroll.viewport.height) {
      // Scroll down just enough to bring the bottom edge into view.
      scroll.scrollTo(current + 1 - scroll.viewport.height)
    }
  })
  // Reading preview() subscribes this effect; reset preview scroll whenever content changes.
  createEffect(() => {
    preview()
    previewScrollRef?.scrollTo(0)
  })
  // Free the native syntax style when the panel unmounts.
  onCleanup(() => {
    try {
      syntax.destroy()
    } catch (error) {
      logError("warn", "Syntax.cleanup", error)
    }
  })
  // Drop the stale textarea reference after the editor subtree unmounts.
  onCleanup(() => {
    editorRef = undefined
  })
  // ── Render ──
  return (
    <box
      width="100%"
      height="100%"
      flexDirection="column"
      // Opaque only while the project browser is open; transparent over the host otherwise.
      backgroundColor={projectOpen() ? PANE_BG : undefined}
      onMouseDown={focusPanel}
    >
      {/* Session header: label, title fallback and available shortcut letters. */}
      <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2} flexDirection="row" gap={1}>
        <text fg={theme.text.base} attributes={TextAttributes.BOLD} wrapMode="none">
          {tr().session}
        </text>
        <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
          {session()?.title ?? props.panel.sessionID}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
          {projectOpen() ? tr().closeProject : tr().openProject} {tr().closePanel} {tr().language}
        </text>
      </box>
      {/* One blank row separates the session header from the project bar. */}
      <box height={1} flexShrink={0} />
      {/* Project bar toggles the tree on click and shows the current contextual hint. */}
      <box
        height={1}
        flexShrink={0}
        paddingLeft={2}
        paddingRight={2}
        flexDirection="row"
        gap={1}
        onMouseUp={handleHeaderMouseUp}
      >
        {/* Folder glyph plus root name; fall back to the full path when the basename is empty. */}
        <text fg={theme.text.action.primary.selected} wrapMode="none">
          {projectOpen() ? FOLDER_OPEN_ICON : FOLDER_ICON} {baseName(root()) || root()}
        </text>
        {/* Current branch sits beside the project name in parentheses; hidden outside a git repository. */}
        <Show when={branch()}>
          <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
            ({branch()})
          </text>
        </Show>
        {/* Flexible spacer pushes the hint to the right edge. */}
        <text fg={theme.text.muted} wrapMode="none" flexGrow={1} />
        {/* Context hint changes with selection and edit mode. */}
        <text fg={theme.text.muted} wrapMode="none">
          {hint()}
        </text>
      </box>
      {/* Error and saved status banner; hidden when there is no transient status. */}
      <Show when={status()}>
        {(value) => (
          <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2}>
            <text
              fg={value().tone === "error" ? theme.text.feedback.error.base : theme.text.feedback.success.base}
              wrapMode="none"
              truncate
            >
              {statusText(value())}
            </text>
          </box>
        )}
      </Show>
      {/* Main split: file tree on the left and file preview/editor on the right. */}
      <box flexGrow={1} minHeight={0} flexDirection="row">
        {/* Tree is shown only while the layout flag is open. */}
        <Show when={projectOpen()}>
          {/* Tree collapses to 20% while a file preview is open so both panes stay visible. */}
          <scrollbox
            ref={setListScrollRef}
            width={selected()?.dir === false ? "20%" : "100%"}
            flexGrow={0}
            flexShrink={0}
            minWidth={0}
            minHeight={0}
            scrollX
            scrollY
            {...scrollProps(theme)}
          >
            {/* Position-keyed rows keep the highlight bound to the selected index. */}
            <Index each={rows()}>
              {(row, position) => (
                <box
                  height={1}
                  flexShrink={0}
                  flexDirection="row"
                  paddingLeft={3}
                  width={listWidth()}
                  minWidth="100%"
                  backgroundColor={position === index() ? theme.text.action.primary.selected : undefined}
                  onMouseUp={createRowMouseUpHandler(position, row)}
                >
                  {(() => {
                    // Share active and icon locals across the row's sibling segments.
                    const active = () => position === index()
                    const icon = () => iconFor(row(), expanded().has(row().path), theme)
                    return (
                      <>
                        {/* Indent guides preserve tree depth on every row. */}
                        <Index each={row().guides}>
                          {(continues) => (
                            <text fg={active() ? PANE_BG : theme.text.muted} wrapMode="none" flexShrink={0}>
                              {continues() ? "│ " : "  "}
                            </text>
                          )}
                        </Index>
                        {/* Folder or file-type glyph; active rows invert to stay readable on the highlight. */}
                        <text fg={active() ? PANE_BG : icon().color} wrapMode="none" flexShrink={0}>
                          {icon().glyph}{" "}
                        </text>
                        {/* Name uses folder color until the row is selected. */}
                        <text
                          fg={active() ? PANE_BG : row().dir ? theme.text.action.secondary.base : theme.text.base}
                          attributes={active() ? TextAttributes.BOLD : undefined}
                          wrapMode="none"
                        >
                          {row().name}
                        </text>
                      </>
                    )
                  })()}
                </box>
              )}
            </Index>
          </scrollbox>
        </Show>
        {/* Preview pane appears only while the project is open and the selected row is a file. */}
        <Show when={projectOpen() && selected()?.dir === false}>
          <box
            flexGrow={1}
            flexBasis={0}
            minWidth={0}
            minHeight={0}
            flexDirection="column"
            paddingLeft={3}
            paddingRight={3}
            paddingTop={1}
            backgroundColor={PANE_BG}
          >
            {/* Non-edit view: path header, media/binary fallbacks and text preview. */}
            <Show when={!editing()}>
              {/* Path plus preview note; the path truncates while the note stays visible. */}
              <box height={1} flexShrink={0} paddingLeft={1} paddingRight={1} flexDirection="row" gap={1}>
                <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
                  {selected()?.path ?? ""}
                </text>
                <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
                  {preview().note}
                </text>
              </box>
              {/* Image files render directly through the host image primitive. */}
              <Show when={selectedImage()}>
                <image source={selected()?.path ?? ""} fit="fit" flexGrow={1} minHeight={0} />
              </Show>
              {/* Videos and host-owned files cannot render inline; offer external open instead. */}
              <Show when={selectedVideo() || selectedExternal()}>
                <box
                  flexGrow={1}
                  minHeight={0}
                  alignItems="center"
                  justifyContent="center"
                  flexDirection="column"
                  gap={1}
                >
                  {/* biome-ignore format: keep custom component props one per line */}
                  <TypeIcon
                    path={selected()?.path ?? ""}
                    color={theme.text.muted}
                  />
                  <text fg={theme.text.muted}>
                    {selectedVideo() ? tr().preview.cannotViewAudio : tr().preview.cannotView}
                  </text>
                  {/* Clickable action opens the file with the host application. */}
                  <text fg={theme.text.action.primary.selected} onMouseUp={openExternally}>
                    {tr().preview.openExternal}
                  </text>
                </box>
              </Show>
              {/* Binary files that are not media/external get a simple fallback with the glyph. */}
              <Show when={!selectedImage() && !selectedVideo() && !selectedExternal() && preview().binary}>
                <box
                  flexGrow={1}
                  minHeight={0}
                  alignItems="center"
                  justifyContent="center"
                  flexDirection="column"
                  gap={1}
                >
                  {/* biome-ignore format: keep custom component props one per line */}
                  <TypeIcon
                    path={selected()?.path ?? ""}
                    color={theme.text.muted}
                  />
                  <text fg={theme.text.muted}>{tr().preview.binaryFile}</text>
                </box>
              </Show>
              {/* Text preview: markdown can render formatted or raw, everything else uses code. */}
              <Show when={!selectedImage() && !preview().binary}>
                {/* Spacer keeps the preview body clear of the path header. */}
                <box height={1} flexShrink={0} />
                {/* Scrollbox allows horizontal and vertical movement of large previews. */}
                <scrollbox
                  ref={setPreviewScrollRef}
                  flexGrow={1}
                  minHeight={0}
                  scrollX
                  scrollY
                  {...scrollProps(theme, { flexDirection: "row" })}
                >
                  <Show
                    when={markdownMode()}
                    fallback={
                      <code
                        content={preview().text}
                        filetype={filetypeFor(selected()?.name ?? "")}
                        syntaxStyle={syntax}
                        width={previewWidth()}
                        wrapMode="none"
                        conceal={false}
                      />
                    }
                  >
                    <markdown content={preview().text} syntaxStyle={syntax} flexGrow={1} />
                  </Show>
                </scrollbox>
              </Show>
            </Show>
            {/* Editor replaces the preview while editing; keyed remounts per file buffer. */}
            <Show when={editing()} keyed>
              {(file) => (
                <textarea
                  ref={setEditorRef}
                  initialValue={file.text}
                  flexGrow={1}
                  minHeight={0}
                  backgroundColor={PANE_BG}
                  focusedBackgroundColor={PANE_BG}
                  textColor={theme.text.base}
                  focusedTextColor={theme.text.base}
                />
              )}
            </Show>
          </box>
        </Show>
      </box>
      {/* MCP server status footer lists each server with its connection state. */}
      <box
        flexShrink={0}
        flexDirection="row"
        flexWrap="wrap"
        gap={1}
        rowGap={0}
        paddingLeft={2}
        paddingRight={2}
        paddingTop={1}
        paddingBottom={1}
      >
        <For each={mcpList()}>
          {(server) => (
            <box flexDirection="row" gap={1}>
              {/* Connected servers use success color; failures use error color. */}
              <text
                fg={
                  server.status.status === "connected"
                    ? theme.text.feedback.success.base
                    : theme.text.feedback.error.base
                }
                wrapMode="none"
              >
                ●
              </text>
              <text fg={theme.text.muted} wrapMode="none">
                {server.name}
              </text>
            </box>
          )}
        </For>
      </box>
    </box>
  )
}
// ── Plugin entry ──
// Register the keymap layers, auto-open hooks and slot renderer; keep the default export at the bottom.
export default Plugin.define({
  id: "sh4dow-file-browser",
  setup(context) {
    // Panel keymap layer delegates to the controller published by the mounted SessionSidebar.
    context.keymap.layer(() => {
      const current = controller()
      return {
        priority: 120,
        enabled: () => !!current && current.enabled(),
        commands: current?.keys() ?? [],
      }
    })
    // Global layer exposes the palette/leader shortcut that opens the panel on demand.
    context.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "sh4dow-file-browser.open",
          title: tr().commands.open,
          group: tr().session,
          palette: true,
          enabled: () => !context.ui.panel.current(),
          bind: "<leader>s",
          run() {
            // Clear any prior dismissal so auto-open and the leader shortcut both work again.
            dismissedSession = undefined
            const result = handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
            if (!result.ok || !result.value) {
              context.ui.toast.show({
                message: tr().errors["Session.open"],
                variant: "error",
              })
            }
          },
        },
      ],
    }))
    // Retry timer used while waiting for the router to land on the target session.
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    // Stop any pending open retry.
    const clearRetry = (): void => {
      if (retryTimer) {
        clearTimeout(retryTimer)
      }
      retryTimer = undefined
    }
    // Try opening the panel on the target session route, retrying up to the attempt cap.
    const requestOpen = (sessionID: string): void => {
      // Respect an explicit dismissal of this session.
      if (sessionID === dismissedSession) {
        return
      }
      clearRetry()
      const attempt = (count: number): void => {
        const route = context.ui.router.current()
        // Open only once the router is actually on the requested session.
        if (route.type === "session" && route.sessionID === sessionID) {
          const result = handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
          if (result.ok && result.value) {
            return
          }
        }
        // Schedule another attempt while attempts remain.
        if (count < OPEN_MAX_ATTEMPTS) {
          retryTimer = setTimeout(() => attempt(count + 1), OPEN_RETRY_MS)
        }
      }
      attempt(0)
    }
    // Auto-open immediately when the current route is already a session.
    const initialRoute = context.ui.router.current()
    if (initialRoute.type === "session") {
      requestOpen(initialRoute.sessionID)
    }
    // Auto-open when the viewed session changes.
    const offViewed = context.data.on("session.viewed", (event) => {
      requestOpen(event.data.sessionID)
    })
    // Auto-open when a session is created.
    const offCreated = context.data.on("session.created", (event) => {
      requestOpen(event.data.sessionID)
    })
    // Mount the panel component into the host session.panel slot for our route only.
    // biome-ignore format: keep custom component props one per line
    const renderPanel = (panel: PanelInput): JSX.Element => (
      <Show when={panel.name === ROUTE}>
        <SessionSidebar
          context={context}
          panel={panel}
        />
      </Show>
    )
    const offSlot = context.ui.slot({
      append: "session.panel",
      render: renderPanel,
    })
    // Tear down timers and host subscriptions when the plugin unloads.
    return () => {
      clearRetry()
      offViewed()
      offCreated()
      offSlot()
    }
  },
})
