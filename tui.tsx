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
import { createEffect, createMemo, createSignal, For, Index, on, onCleanup, Show } from "solid-js"
import {
  listEntries,
  loadPreview,
  openPath,
  type PreviewSource,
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
import { scrollProps, solidBg } from "./syntax"

type Row = TreeRow

interface Controller {
  enabled: () => boolean
  keys: () => KeymapCommand[]
}

type Status = { key: ErrorKey | "saved"; tone: "error" | "success" }

const ROUTE = "sh4dow-file-browser"

const OPEN_RETRY_MS = 100
const OPEN_MAX_ATTEMPTS = 60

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

const PREVIEW_LINES = 500
const PREVIEW_COLS = 400
const PREVIEW_BYTES = 256 * 1024
const PREVIEW_CACHE_MAX = 200
const EDIT_LIMIT_BYTES = 2 * 1024 * 1024
const SCROLL_STEP = 4

const [controller, setController] = createSignal<Controller>()
const [language, setLanguage] = createSignal<Locale>("en")
const tr = (): Messages => MESSAGES[language()]
const formatCount = (value: number): string => new Intl.NumberFormat(language()).format(value)
let dismissedSession: string | undefined

const createSyntaxStyle = (theme: Plugin.Context["theme"], owner: NativeResourceOwner): SyntaxStyle => {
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
  const syntax = theme.syntax
  const markdown = theme.markdown
  const feedback = theme.text.feedback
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

function TypeIcon(props: { path: string; color: string }) {
  return (
    <text fg={props.color} wrapMode="none">
      {EXTS[extOf(props.path)]?.icon ?? FILE_ICON}
    </text>
  )
}

function SessionSidebar(props: { context: Plugin.Context; panel: PanelInput }) {
  const context = props.context
  const theme = context.theme
  const syntax = createSyntaxStyle(theme, context.renderer.nativeScene)
  onCleanup(() => {
    try {
      syntax.destroy()
    } catch (error) {
      logError("warn", "Syntax.cleanup", error)
    }
  })

  const [status, setStatus] = createSignal<Status>()
  const reportError = (key: ErrorKey): void => {
    setStatus({
      key,
      tone: "error",
    })
  }
  const reportSaved = (): void => {
    setStatus({
      key: "saved",
      tone: "success",
    })
  }
  const clearStatus = (): void => setStatus(undefined)
  const statusText = (value: Status): string => (value.key === "saved" ? tr().status.saved : tr().errors[value.key])

  const session = () => context.data.session.get(props.panel.sessionID)
  const location = () => session()?.location ?? context.data.location.default()
  const root = () => location().directory

  const [layout, updateLayout] = context.storage.memory<{ open: boolean }>("layout", {
    initial: { open: false },
  })
  const filesOpen = () => layout.open

  const [storedLanguage, updateLanguage] = context.storage.store<{ locale: Locale }>("language", {
    initial: { locale: "en" },
  })
  createEffect(
    on(
      () => storedLanguage.locale,
      (locale) => setLanguage(locale),
    ),
  )

  const toggleLanguage = (): void => {
    const next: Locale = language() === "en" ? "es" : "en"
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
        reportError("Language.toggle")
      }
    })
  }

  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const [dirs, setDirs] = createSignal<Record<string, TreeEntry[]>>({})
  const [gitignored, setGitignored] = createSignal<Set<string>>(new Set())
  const [index, setIndex] = createSignal(0)
  const [editing, setEditing] = createSignal<{ path: string; text: string } | null>(null)
  const [markdownPreview, setMarkdownPreview] = createSignal(false)
  const previewCache = new Map<string, PreviewSource>()
  let editor: TextareaRenderable | undefined
  onCleanup(() => (editor = undefined))

  let listScroll: ScrollBoxRenderable | undefined
  let previewScroll: ScrollBoxRenderable | undefined

  const loadDir = (dir: string): void => {
    if (dirs()[dir]) {
      return
    }
    const ignored = new Set([...IGNORED, ...gitignored()])
    const result = listEntries(dir, ignored)
    if (!result.ok) {
      reportError("Tree.walk")
      return
    }
    setDirs((prev) => ({ ...prev, [dir]: result.value }))
  }

  createEffect(
    on(root, (dir) => {
      setDirs({})
      setExpanded(new Set<string>())
      setIndex(0)
      setGitignored(readGitignore(dir))
      loadDir(dir)
    }),
  )

  const rows = createMemo(() => flattenTree(root(), dirs(), expanded()))

  createEffect(() => {
    const total = rows().length
    if (total) {
      setIndex((current) => clampIndex(current, total))
    }
  })

  const selected = () => rows()[clampIndex(index(), rows().length)]

  const isImage = (row: Row | undefined) => !!row && !row.dir && PHOTO_EXTS.has(extOf(row.name))
  const isVideo = (row: Row | undefined) => !!row && !row.dir && VIDEO_EXTS.has(extOf(row.name))
  const isExternal = (row: Row | undefined) => !!row && !row.dir && EXTERNAL_EXTS.has(extOf(row.name))
  const isMarkdown = (row: Row | undefined) => !!row && !row.dir && MARKDOWN_EXTS.has(extOf(row.name))
  const selectedImage = createMemo(() => isImage(selected()))
  const selectedVideo = createMemo(() => isVideo(selected()))
  const selectedExternal = createMemo(() => isExternal(selected()))
  const markdownMode = createMemo(() => markdownPreview() && isMarkdown(selected()))

  createEffect(
    on(
      () => selected()?.path,
      () => setMarkdownPreview(false),
    ),
  )

  const preview = createMemo(() => {
    const row = selected()
    if (!row) {
      return { text: "", note: tr().preview.noFiles, binary: false }
    }
    if (row.dir) {
      return { text: "", note: "", binary: false }
    }
    if (isImage(row)) {
      return { text: "", note: tr().preview.image, binary: true }
    }
    if (isVideo(row)) {
      return { text: "", note: tr().preview.video, binary: true }
    }
    if (isExternal(row)) {
      return { text: "", note: extOf(row.name), binary: true }
    }
    const loaded = loadPreview(row.path, PREVIEW_BYTES)
    if (!loaded.ok) {
      return { text: "", note: tr().errors["Preview.load"], binary: false }
    }
    let source = previewCache.get(row.path)
    if (!source || source.mtime !== loaded.value.mtime) {
      source = loaded.value
      if (previewCache.size > PREVIEW_CACHE_MAX) {
        previewCache.clear()
      }
      previewCache.set(row.path, source)
    }
    if (isBinaryText(source.text)) {
      return { text: "", note: tr().preview.binary, binary: true }
    }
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

  const canEdit = () => {
    const row = selected()
    return !!row && !row.dir && !preview().binary
  }

  const previewWidth = createMemo(() => {
    let max = 1
    for (const line of preview().text.split("\n")) max = Math.max(max, line.length)
    return max
  })

  const listWidth = createMemo(() => {
    let max = 1
    for (const row of rows()) max = Math.max(max, 6 + row.depth * 2 + row.name.length)
    return max
  })

  const mcpList = createMemo(() => context.data.location.mcp.server.list(location()) ?? [])

  const move = (delta: number) => {
    const total = rows().length
    if (!total) {
      return
    }
    setIndex((current) => Math.max(0, Math.min(total - 1, current + delta)))
  }

  const activate = () => {
    const row = selected()
    if (!row) {
      return
    }
    if (row.dir) {
      setExpanded((prev) => {
        const next = new Set(prev)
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

  const collapse = () => {
    const row = selected()
    if (!row) {
      return
    }
    if (row.dir && expanded().has(row.path)) {
      setExpanded((prev) => {
        const next = new Set(prev)
        next.delete(row.path)
        return next
      })
      return
    }
    const parent = parentOf(row.path)
    if (parent === root()) {
      return
    }
    const target = rows().findIndex((item) => item.path === parent)
    if (target >= 0) {
      setIndex(target)
    }
  }

  const toggleFiles = () => {
    const opening = !filesOpen()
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
    if (opening) {
      loadDir(root())
    }
  }

  const refresh = () => {
    clearStatus()
    setDirs({})
    loadDir(root())
  }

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
    if (isBinaryText(result.value.text)) {
      return
    }
    setEditing({
      path: row.path,
      text: result.value.text,
    })
  }

  const saveEdit = () => {
    const file = editing()
    if (!file || !editor) {
      return
    }
    const text = editor.plainText
    const result = saveText(file.path, text)
    if (!result.ok) {
      reportError("File.save")
      return
    }
    reportSaved()
    setEditing(null)
    props.panel.focus()
  }

  const cancelEdit = () => {
    setEditing(null)
    props.panel.focus()
  }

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

  const close = () => {
    dismissedSession = props.panel.sessionID
    props.panel.close()
  }

  const hint = createMemo(() => {
    if (editing()) {
      return tr().hint.save
    }
    const base = canEdit()
      ? tr().hint.edit
      : selectedVideo()
        ? tr().hint.openVideo
        : selectedExternal()
          ? tr().hint.openFile
          : selectedImage()
            ? tr().hint.openImage
            : ""
    const markdown = isMarkdown(selected()) ? (markdownMode() ? tr().hint.markdownCode : tr().hint.markdownPreview) : ""
    return [base, markdown].filter(Boolean).join(" · ")
  })

  const showHelp = async (): Promise<void> => {
    const lines = commands()
      .filter((command) => command.bind)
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
    props.panel.focus()
  }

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

  const scrollDelta = (x: number, y: number): { x: number; y: number } => ({
    x,
    y,
  })

  const commands = createMemo<KeymapCommand[]>(() => [
    cmd("down", tr().commands.down, "down,j", () => move(1)),
    cmd("up", tr().commands.up, "up,k", () => move(-1)),
    cmd("enter", tr().commands.enter, "enter,right,l", activate),
    cmd("left", tr().commands.left, "left,h", collapse),
    cmd("scroll-x-left", tr().commands.scrollLeft, "shift+left", () =>
      listScroll?.scrollBy(scrollDelta(-SCROLL_STEP, 0)),
    ),
    cmd("scroll-x-right", tr().commands.scrollRight, "shift+right", () =>
      listScroll?.scrollBy(scrollDelta(SCROLL_STEP, 0)),
    ),
    cmd("preview-left", tr().commands.previewLeft, "alt+left", () =>
      previewScroll?.scrollBy(scrollDelta(-SCROLL_STEP, 0)),
    ),
    cmd("preview-right", tr().commands.previewRight, "alt+right", () =>
      previewScroll?.scrollBy(scrollDelta(SCROLL_STEP, 0)),
    ),
    cmd("preview-up", tr().commands.previewUp, "alt+up", () => previewScroll?.scrollBy(scrollDelta(0, -1))),
    cmd("preview-down", tr().commands.previewDown, "alt+down", () => previewScroll?.scrollBy(scrollDelta(0, 1))),
    cmd("edit", tr().commands.edit, "e", startEdit, canEdit),
    cmd(
      "markdown",
      tr().commands.markdown,
      "m",
      () => {
        setMarkdownPreview((value) => !value)
      },
      () => isMarkdown(selected()),
    ),
    cmd("open-external", tr().commands.openExternal, "o", openExternally, () =>
      Boolean(selectedImage() || selectedVideo() || selectedExternal()),
    ),
    cmd("files", tr().commands.files, "f", toggleFiles),
    cmd("language", tr().commands.language, "t", toggleLanguage),
    cmd("help", tr().commands.help, "?", showHelp),
    cmd("refresh", tr().commands.refresh, "r", refresh),
    cmd("close", tr().commands.close, "q", close),
  ])

  const editCommands = createMemo<KeymapCommand[]>(() => [
    cmd("save", tr().commands.save, "ctrl+s", saveEdit),
    cmd("cancel", tr().commands.cancel, "escape", cancelEdit),
  ])

  const instance: Controller = {
    enabled: () => !!editing() || props.panel.focused,
    keys: () => (editing() ? editCommands() : commands()),
  }
  createEffect(() => setController(instance))
  onCleanup(() => {
    if (controller() === instance) {
      setController(undefined)
    }
  })

  createEffect(() => {
    const current = index()
    const scroll = listScroll
    if (!scroll) {
      return
    }
    if (current < scroll.scrollTop) {
      scroll.scrollTo(current)
    } else if (current + 1 > scroll.scrollTop + scroll.viewport.height) {
      scroll.scrollTo(current + 1 - scroll.viewport.height)
    }
  })

  createEffect(() => {
    preview()
    previewScroll?.scrollTo(0)
  })

  return (
    <box
      width="100%"
      height="100%"
      flexDirection="column"
      backgroundColor={theme.background.raised.base}
      onMouseDown={() => props.panel.focus()}
    >
      <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2} flexDirection="row" gap={1}>
        <text fg={theme.text.base} attributes={TextAttributes.BOLD} wrapMode="none">
          {tr().session}
        </text>
        <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
          {session()?.title ?? props.panel.sessionID}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
          {filesOpen() ? tr().closeProject : tr().openProject} {tr().closePanel} {tr().language}
        </text>
      </box>

      <box height={1} flexShrink={0} />

      <box
        height={1}
        flexShrink={0}
        paddingLeft={2}
        paddingRight={2}
        flexDirection="row"
        gap={1}
        onMouseUp={() => {
          if (!editing()) {
            toggleFiles()
          }
        }}
      >
        <text fg={theme.text.action.primary.selected} wrapMode="none">
          {filesOpen() ? FOLDER_OPEN_ICON : FOLDER_ICON} {baseName(root()) || root()}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexGrow={1} />
        <text fg={theme.text.muted} wrapMode="none">
          {hint()}
        </text>
      </box>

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

      <box flexGrow={1} minHeight={0} flexDirection="row">
        <Show when={filesOpen()}>
          <scrollbox
            ref={(element: ScrollBoxRenderable) => (listScroll = element)}
            width={selected()?.dir === false ? "20%" : "100%"}
            flexGrow={0}
            flexShrink={0}
            minWidth={0}
            minHeight={0}
            scrollX
            scrollY
            {...scrollProps(theme)}
          >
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
                  onMouseUp={() => {
                    if (editing()) {
                      return
                    }
                    setIndex(position)
                    props.panel.focus()
                    if (row().dir) {
                      activate()
                    }
                  }}
                >
                  {(() => {
                    const active = () => position === index()
                    const icon = () => iconFor(row(), expanded().has(row().path), theme)
                    return (
                      <>
                        <Index each={row().guides}>
                          {(continues) => (
                            <text fg={active() ? solidBg(theme) : theme.text.muted} wrapMode="none" flexShrink={0}>
                              {continues() ? "│ " : "  "}
                            </text>
                          )}
                        </Index>
                        <text fg={active() ? solidBg(theme) : icon().color} wrapMode="none" flexShrink={0}>
                          {icon().glyph}{" "}
                        </text>
                        <text
                          fg={
                            active() ? solidBg(theme) : row().dir ? theme.text.action.secondary.base : theme.text.base
                          }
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

          <Show when={selected()?.dir === false}>
            <box
              flexGrow={1}
              flexBasis={0}
              minWidth={0}
              minHeight={0}
              flexDirection="column"
              paddingLeft={3}
              paddingRight={3}
              paddingTop={1}
              backgroundColor={solidBg(theme)}
            >
              <Show when={!editing()}>
                <box height={1} flexShrink={0} paddingLeft={1} paddingRight={1} flexDirection="row" gap={1}>
                  <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
                    {selected()?.path ?? ""}
                  </text>
                  <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
                    {preview().note}
                  </text>
                </box>

                <Show when={selectedImage()}>
                  <image source={selected()?.path ?? ""} fit="fit" flexGrow={1} minHeight={0} />
                </Show>
                <Show when={selectedVideo() || selectedExternal()}>
                  <box
                    flexGrow={1}
                    minHeight={0}
                    alignItems="center"
                    justifyContent="center"
                    flexDirection="column"
                    gap={1}
                  >
                    <TypeIcon path={selected()?.path ?? ""} color={theme.text.muted} />
                    <text fg={theme.text.muted}>
                      {selectedVideo() ? tr().preview.cannotViewAudio : tr().preview.cannotView}
                    </text>
                    <text fg={theme.text.action.primary.selected} onMouseUp={openExternally}>
                      {tr().preview.openExternal}
                    </text>
                  </box>
                </Show>
                <Show when={!selectedImage() && !selectedVideo() && !selectedExternal() && preview().binary}>
                  <box
                    flexGrow={1}
                    minHeight={0}
                    alignItems="center"
                    justifyContent="center"
                    flexDirection="column"
                    gap={1}
                  >
                    <TypeIcon path={selected()?.path ?? ""} color={theme.text.muted} />
                    <text fg={theme.text.muted}>{tr().preview.binaryFile}</text>
                  </box>
                </Show>
                <Show when={!selectedImage() && !preview().binary}>
                  <box height={1} flexShrink={0} />

                  <scrollbox
                    ref={(element: ScrollBoxRenderable) => (previewScroll = element)}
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
              <Show when={editing()} keyed>
                {(file) => (
                  <textarea
                    ref={(element: TextareaRenderable) => {
                      editor = element
                      element.focus()
                    }}
                    initialValue={file.text}
                    flexGrow={1}
                    minHeight={0}
                    backgroundColor={solidBg(theme)}
                    focusedBackgroundColor={solidBg(theme)}
                    textColor={theme.text.base}
                    focusedTextColor={theme.text.base}
                  />
                )}
              </Show>
            </box>
          </Show>
        </Show>
      </box>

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
              <text
                fg={
                  server.status.status === "connected"
                    ? theme.text.feedback.success.base
                    : theme.text.feedback.error.base
                }
                wrapMode="none"
              >
                {server.status.status === "connected" ? tr().mcp.connected : tr().mcp.error}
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

export default Plugin.define({
  id: "sh4dow-file-browser",
  setup(context) {
    context.keymap.layer(() => {
      const current = controller()
      return {
        priority: 120,
        enabled: () => !!current && current.enabled(),
        commands: current?.keys() ?? [],
      }
    })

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

    let retryTimer: ReturnType<typeof setTimeout> | undefined

    const clearRetry = () => {
      if (retryTimer) {
        clearTimeout(retryTimer)
      }
      retryTimer = undefined
    }

    const requestOpen = (sessionID: string) => {
      if (sessionID === dismissedSession) {
        return
      }
      clearRetry()
      const attempt = (count: number) => {
        const route = context.ui.router.current()
        if (route.type === "session" && route.sessionID === sessionID) {
          const result = handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
          if (result.ok && result.value) {
            return
          }
        }
        if (count < OPEN_MAX_ATTEMPTS) {
          retryTimer = setTimeout(() => attempt(count + 1), OPEN_RETRY_MS)
        }
      }
      attempt(0)
    }

    const initialRoute = context.ui.router.current()
    if (initialRoute.type === "session") {
      requestOpen(initialRoute.sessionID)
    }

    const offViewed = context.data.on("session.viewed", (event) => {
      requestOpen(event.data.sessionID)
    })
    const offCreated = context.data.on("session.created", (event) => {
      requestOpen(event.data.sessionID)
    })

    const offSlot = context.ui.slot({
      append: "session.panel",
      render: (panel) => (
        <Show when={panel.name === ROUTE}>
          <SessionSidebar context={context} panel={panel} />
        </Show>
      ),
    })

    return () => {
      clearRetry()
      offViewed()
      offCreated()
      offSlot()
    }
  },
})
