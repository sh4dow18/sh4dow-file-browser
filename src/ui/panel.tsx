/** @jsxImportSource @opentui/solid */
import type { KeymapCommand } from "@opencode/plugin/tui/context"
import type { ScrollBoxRenderable, TextareaRenderable } from "@opentui/core"
import type { JSX } from "@opentui/solid"
import { createEffect, createMemo, createSignal, on, onCleanup, Show } from "solid-js"
import { EXTERNAL_EXTS, MARKDOWN_EXTS, PHOTO_EXTS, VIDEO_EXTS } from "../constants/filetypes"
import {
  EDIT_LIMIT_BYTES,
  IGNORED,
  PREVIEW_BYTES,
  PREVIEW_CACHE_MAX,
  PREVIEW_COLS,
  PREVIEW_LINES,
  ROUTE,
  SCROLL_STEP,
} from "../constants/panel"
import { clampIndex, extOf, parentOf } from "../lib/paths"
import { clipLines, isBinaryText } from "../lib/text"
import { flattenTree } from "../lib/tree"
import { listEntries } from "../services/entries"
import { readGitBranch, readGitignore } from "../services/git"
import { handleAsync, logError } from "../services/logging"
import { openPath } from "../services/open"
import { loadPreview } from "../services/preview"
import { readTextLimited, saveText } from "../services/text"
import { dismissSession, formatCount, language, setLanguage, tr } from "../state/module"
import type { SessionSidebarProps } from "../types/components"
import type { EditorBuffer, LanguageMemory, LayoutMemory, ScrollDelta, Status } from "../types/panel"
import type { PreviewSource, PreviewView } from "../types/preview"
import type { ErrorKey, Locale } from "../types/strings"
import type { Row, TreeEntry } from "../types/tree"
import { EditorPane } from "./editor-pane"
import { Footer } from "./footer"
import { Header } from "./header"
import { PreviewPane } from "./preview-pane"
import { createSyntaxStyle } from "./syntax"
import { PANE_BG } from "./theme"
import { TreeList } from "./tree-list"
// File browser panel mounted in the host session.panel slot.
export function SessionSidebar(props: SessionSidebarProps): JSX.Element {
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
  // Sync locale once at mount; the host store proxy goes stale after writes, so never re-sync reactively.
  setLanguage(storedLanguage.locale)
  // Tree expansion and per-directory listings are cached for the current root.
  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const [dirs, setDirs] = createSignal<Record<string, TreeEntry[]>>({})
  const [gitignored, setGitignored] = createSignal<Set<string>>(new Set())
  // Selected row index; clamped whenever the visible row list changes.
  const [index, setIndex] = createSignal(0)
  // Open editor buffer; null means the preview view is active.
  const [editing, setEditing] = createSignal<EditorBuffer | null>(null)
  // Local epoch bumped on each language toggle; keyed remount below re-reads tr() because host text insertion may not repaint on module-signal change.
  const [localeEpoch, setLocaleEpoch] = createSignal(0)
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
  const preview = createMemo<PreviewView>(() => {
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
  // Flip between English and Spanish, applying locally at once and persisting for the next mount.
  const toggleLanguage = (): void => {
    const current: Locale = language()
    const next: Locale = current === "en" ? "es" : "en"
    // Apply immediately; only a failed persist below reverts this.
    setLanguage(next)
    // Bump the local epoch so the keyed subtree remounts with fresh localized strings.
    setLocaleEpoch((epoch) => epoch + 1)
    // Persist through the host storage wrapper so failures become banner errors.
    const result = handleAsync(
      () =>
        updateLanguage((draft) => {
          draft.locale = next
        }),
      "Language.toggle",
    )
    void result.then((saved) => {
      if (saved.ok) {
        clearStatus()
      } else {
        // Persist failed; restore the previous locale and surface the banner error.
        setLanguage(current)
        setLocaleEpoch((epoch) => epoch + 1)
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
    dismissSession(props.panel.sessionID)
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
  // Register the panel layer here, inside the slot subtree; host disposes it on unmount.
  context.keymap.layer(() => ({
    priority: 120,
    enabled: (): boolean => !!editing() || props.panel.focused,
    commands: editing() ? editCommands() : commands(),
  }))
  // ── Effects & cleanup ──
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
    <Show when={`locale-${localeEpoch()}`} keyed>
      <box
        width="100%"
      height="100%"
      flexDirection="column"
      // Opaque only while the project browser is open; transparent over the host otherwise.
      backgroundColor={projectOpen() ? PANE_BG : undefined}
      onMouseDown={focusPanel}
    >
      <Header
        context={context}
        title={session()?.title ?? props.panel.sessionID}
        projectOpen={projectOpen()}
        root={root()}
        branch={branch()}
        hint={hint()}
        status={status()}
        onToggleProject={handleHeaderMouseUp}
      />
      {/* Main split: file tree on the left and file preview/editor on the right. */}
      <box flexGrow={1} minHeight={0} flexDirection="row">
        {/* Tree is shown only while the layout flag is open. */}
        <Show when={projectOpen()}>
          <TreeList
            context={context}
            rows={rows()}
            index={index()}
            expanded={expanded()}
            listWidth={listWidth()}
            narrow={selected()?.dir === false}
            onRowMouseUp={createRowMouseUpHandler}
            setListScrollRef={setListScrollRef}
          />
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
              <PreviewPane
                context={context}
                syntax={syntax}
                selected={selected()}
                preview={preview()}
                markdownMode={markdownMode()}
                selectedImage={selectedImage()}
                selectedVideo={selectedVideo()}
                selectedExternal={selectedExternal()}
                previewWidth={previewWidth()}
                setPreviewScrollRef={setPreviewScrollRef}
                onOpenExternally={openExternally}
              />
            </Show>
            {/* Editor replaces the preview while editing; keyed remounts per file buffer. */}
            <Show when={editing()} keyed>
              {(file) => <EditorPane context={context} file={file} setEditorRef={setEditorRef} />}
            </Show>
          </box>
        </Show>
      </box>
      {/* MCP server status footer lists each server with its connection state. */}
      <Footer context={context} servers={mcpList()} />
      </box>
    </Show>
  )
}
