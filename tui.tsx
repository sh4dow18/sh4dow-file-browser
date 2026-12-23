/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { KeymapCommand, PanelInput } from "@opencode/plugin/tui/context"
import { SyntaxStyle, TextAttributes, type NativeResourceOwner, type ScrollBoxRenderable, type TextareaRenderable, type ThemeTokenStyle } from "@opentui/core"
import { For, Index, Show, createEffect, createMemo, createSignal, on, onCleanup } from "solid-js"
import { readdirSync, readFileSync, writeFileSync, appendFileSync, statSync } from "node:fs"
import { spawn } from "node:child_process"
import { homedir } from "node:os"
import path from "node:path"
import { clampIndex, clipLines, extOf, filetypeFor, isBinaryText, readHead } from "./lib"
import { MESSAGES, type ErrorKey, type Locale } from "./strings"

const ROUTE = "sh4dow-file-browser"

const OPEN_RETRY_MS = 100
const OPEN_MAX_ATTEMPTS = 60

const LOG_FILE = path.join(
  process.env.XDG_DATA_HOME ?? path.join(homedir(), ".local", "share"),
  "opencode",
  "log",
  "opencode.log",
)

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
const EDIT_LIMIT_BYTES = 2 * 1024 * 1024
const SCROLL_STEP = 4

// Contrast background for panel areas: the theme may be transparent.
const PANE_BG = "black"

const FOLDER_ICON = "\ue5ff"
const FOLDER_OPEN_ICON = "\ue5fe"
const FILE_ICON = "\uf15b"

type Entry = { name: string; dir: boolean }
type Row = { path: string; name: string; depth: number; dir: boolean; guides: boolean[] }

type ExtKind = "code" | "data" | "doc" | "external" | "image" | "photo" | "shell" | "video"
type ExtSpec = { icon?: string; kind?: ExtKind }

const EXTS: Record<string, ExtSpec> = {
  ts: { icon: "\ue628", kind: "code" },
  tsx: { icon: "\ue7ba", kind: "code" },
  js: { icon: "\ue60c", kind: "code" },
  jsx: { icon: "\ue625", kind: "code" },
  mjs: { icon: "\ue60c", kind: "code" },
  cjs: { icon: "\ue60c", kind: "code" },
  json: { icon: "\ue60b", kind: "data" },
  jsonc: { icon: "\ue60b", kind: "data" },
  md: { icon: "\uf48a", kind: "doc" },
  mdx: { icon: "\uf48a", kind: "doc" },
  markdown: { kind: "doc" },
  yaml: { icon: "\ue8eb", kind: "data" },
  yml: { icon: "\ue8eb", kind: "data" },
  toml: { icon: "\ue6b2", kind: "data" },
  ini: { icon: "\ue615", kind: "data" },
  sh: { icon: "\ue795", kind: "shell" },
  bash: { icon: "\ue760", kind: "shell" },
  zsh: { icon: "\ue795", kind: "shell" },
  ps1: { icon: "\u{f0a0a}", kind: "shell" },
  py: { icon: "\ue606" },
  rs: { icon: "\ue68b" },
  go: { icon: "\ue627" },
  html: { icon: "\ue736" },
  htm: { icon: "\ue60e" },
  css: { icon: "\ue6b8" },
  scss: { icon: "\ue603" },
  sql: { icon: "\ue706" },
  c: { icon: "\ue61e" },
  h: { icon: "\uf0fd" },
  cpp: { icon: "\ue61d" },
  cc: { icon: "\ue61d" },
  hpp: { icon: "\uf0fd" },
  java: { icon: "\ue738" },
  kt: { icon: "\ue634" },
  lua: { icon: "\ue620" },
  php: { icon: "\ue608" },
  rb: { icon: "\ue791" },
  swift: { icon: "\ue755" },
  xml: { icon: "\u{f05c0}" },
  png: { icon: "\ue60d", kind: "photo" },
  jpg: { icon: "\ue60d", kind: "photo" },
  jpeg: { icon: "\ue60d", kind: "photo" },
  gif: { icon: "\ue60d", kind: "photo" },
  webp: { icon: "\ue60d", kind: "photo" },
  svg: { icon: "\u{f0721}", kind: "image" },
  ico: { icon: "\ue60d", kind: "image" },
  bmp: { icon: "\ue60d", kind: "image" },
  lock: { icon: "\ue672" },
  txt: { icon: "\u{f0219}" },
  pdf: { icon: "\ueaeb", kind: "external" },
  mp4: { icon: "\uf03d", kind: "video" },
  mkv: { icon: "\uf03d", kind: "video" },
  mov: { icon: "\uf03d", kind: "video" },
  avi: { icon: "\uf03d", kind: "video" },
  webm: { icon: "\uf03d", kind: "video" },
  m4v: { icon: "\uf03d", kind: "video" },
  wmv: { icon: "\uf03d", kind: "video" },
  flv: { icon: "\uf03d", kind: "video" },
  mpg: { icon: "\uf03d", kind: "video" },
  mpeg: { icon: "\uf03d", kind: "video" },
  ogv: { icon: "\uf03d", kind: "video" },
  "3gp": { icon: "\uf03d", kind: "video" },
  doc: { icon: "\uf1c2", kind: "external" },
  docx: { icon: "\uf1c2", kind: "external" },
  odt: { icon: "\uf1c2", kind: "external" },
  rtf: { icon: "\uf1c2", kind: "external" },
  xls: { icon: "\uf1c3", kind: "external" },
  xlsx: { icon: "\uf1c3", kind: "external" },
  ods: { icon: "\uf1c3", kind: "external" },
  ppt: { icon: "\uf1c4", kind: "external" },
  pptx: { icon: "\uf1c4", kind: "external" },
  odp: { icon: "\uf1c4", kind: "external" },
  epub: { icon: "\uf02d", kind: "external" },
  zip: { icon: "\uf410" },
  log: { icon: "\u{f0331}" },
  makefile: { icon: "\ue779" },
}

const extsOfKind = (...kinds: ExtKind[]) =>
  new Set(
    Object.entries(EXTS)
      .filter(([, spec]) => spec.kind !== undefined && kinds.includes(spec.kind))
      .map(([ext]) => ext),
  )

const PHOTO_EXTS = extsOfKind("photo")
const VIDEO_EXTS = extsOfKind("video")
const EXTERNAL_EXTS = extsOfKind("external")
const MARKDOWN_EXTS = extsOfKind("doc")

function iconFor(row: Row, open: boolean, theme: Plugin.Context["theme"]) {
  if (row.dir) return { glyph: open ? FOLDER_OPEN_ICON : FOLDER_ICON, color: theme.text.action.secondary.base }
  const spec = EXTS[extOf(row.name)]
  const glyph = spec?.icon ?? FILE_ICON
  switch (spec?.kind) {
    case "doc":
      return { glyph, color: theme.markdown.link }
    case "code":
      return { glyph, color: theme.syntax.function }
    case "data":
      return { glyph, color: theme.syntax.number }
    case "shell":
      return { glyph, color: theme.syntax.string }
    case "image":
    case "photo":
      return { glyph, color: theme.syntax.type }
    default:
      return { glyph, color: theme.text.muted }
  }
}

const scrollProps = (theme: Plugin.Context["theme"], content: Record<string, unknown> = {}) => ({
  wrapperOptions: { backgroundColor: PANE_BG },
  viewportOptions: { backgroundColor: PANE_BG },
  contentOptions: { backgroundColor: PANE_BG, ...content },
  horizontalScrollbarOptions: {
    showArrows: false,
    height: 1,
    trackOptions: { backgroundColor: PANE_BG, foregroundColor: theme.text.action.primary.selected },
  },
  verticalScrollbarOptions: {
    showArrows: false,
    width: 1,
    trackOptions: { backgroundColor: PANE_BG, foregroundColor: theme.text.action.primary.selected },
  },
})

function createSyntaxStyle(theme: Plugin.Context["theme"], owner: NativeResourceOwner) {
  const rule = (
    scope: string[],
    foreground: string,
    extra: Omit<ThemeTokenStyle["style"], "foreground" | "background"> = {},
  ): ThemeTokenStyle => ({
    scope,
    style: { foreground, ...extra },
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

type Result<T> = { ok: true; value: T } | { ok: false }

const logError = (level: "error" | "warn" | "info", actionName: string, error: unknown) => {
  const detail = (error instanceof Error ? `${error.name}: ${error.message}` : String(error))
    .replace(/[\r\n"]+/g, " ")
    .slice(0, 300)
  const line = `timestamp=${new Date().toISOString()} level=${level.toUpperCase()} message="sh4dow-file-browser ${actionName}" error="${detail}"\n`
  try {
    appendFileSync(LOG_FILE, line)
  } catch {
    // Logging must never break the TUI.
  }
}

const handleAsync = <T,>(fn: () => T, actionName: string): Result<T> => {
  try {
    return { ok: true, value: fn() }
  } catch (error) {
    logError("error", actionName, error)
    return { ok: false }
  }
}

interface Controller {
  enabled: () => boolean
  keys: () => KeymapCommand[]
}

const [controller, setController] = createSignal<Controller>()
const [language, setLanguage] = createSignal<Locale>("en")
const t = () => MESSAGES[language()]
let dismissedSession: string | undefined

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

  const [status, setStatus] = createSignal<ErrorKey>()
  const reportError = (key: ErrorKey) => setStatus(key)
  const clearStatus = () => setStatus(undefined)

  const session = () => context.data.session.get(props.panel.sessionID)
  const location = () => session()?.location ?? context.data.location.default()
  const root = () => location().directory

  const [layout, updateLayout] = context.storage.memory<{ open: boolean }>("layout", {
    initial: { open: false },
  })
  const filesOpen = () => layout.open

  const [storedLanguage, updateLanguage] = context.storage.memory<{ locale: Locale }>("language", {
    initial: { locale: "en" },
  })
  createEffect(on(() => storedLanguage.locale, (locale) => setLanguage(locale)))

  const toggleLanguage = () => {
    const next: Locale = language() === "en" ? "es" : "en"
    if (
      !handleAsync(
        () =>
          updateLanguage((draft) => {
            draft.locale = next
          }),
        "Language.toggle",
      ).ok
    ) {
      reportError("Language.toggle")
      return
    }
    clearStatus()
  }

  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const [dirs, setDirs] = createSignal<Record<string, Entry[]>>({})
  const [index, setIndex] = createSignal(0)
  const [version, setVersion] = createSignal(0)
  const [editing, setEditing] = createSignal<{ path: string; text: string } | null>(null)
  const [markdownPreview, setMarkdownPreview] = createSignal(false)
  let editor: TextareaRenderable | undefined
  onCleanup(() => (editor = undefined))

  let listScroll: ScrollBoxRenderable | undefined
  let previewScroll: ScrollBoxRenderable | undefined

  const loadDir = (dir: string) => {
    if (dirs()[dir]) return
    const result = handleAsync(
      () =>
        readdirSync(dir, { withFileTypes: true })
          .filter((entry) => !IGNORED.has(entry.name))
          .map((entry) => ({ name: entry.name, dir: entry.isDirectory() }))
          .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name)),
      "Tree.walk",
    )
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
      loadDir(dir)
    }),
  )

  const rows = createMemo(() => {
    const out: Row[] = []
    const walk = (dir: string, depth: number, parentGuides: boolean[]) => {
      const entries = dirs()[dir] ?? []
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i]
        const target = path.join(dir, entry.name)
        out.push({ path: target, name: entry.name, depth, dir: entry.dir, guides: parentGuides })
        if (entry.dir && expanded().has(target)) walk(target, depth + 1, [...parentGuides, i < entries.length - 1])
      }
    }
    walk(root(), 0, [])
    return out
  })

  createEffect(() => {
    const total = rows().length
    if (total) setIndex((current) => clampIndex(current, total))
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

  const preview = createMemo(() => {
    version() // cache-buster: fuerza releer el archivo tras guardar o refrescar
    const row = selected()
    if (!row) return { text: "", note: t().preview.noFiles, binary: false }
    if (row.dir) return { text: "", note: "", binary: false }
    if (isImage(row)) return { text: "", note: t().preview.image, binary: true }
    if (isVideo(row)) return { text: "", note: t().preview.video, binary: true }
    if (isExternal(row)) return { text: "", note: extOf(row.name), binary: true }
    const result = handleAsync(() => readHead(row.path, PREVIEW_BYTES), "Preview.load")
    if (!result.ok) return { text: "", note: t().errors["Preview.load"], binary: false }
    const { text, truncated } = result.value
    if (isBinaryText(text)) return { text: "", note: t().preview.binary, binary: true }
    const clipped = clipLines(text, PREVIEW_LINES, PREVIEW_COLS)
    return {
      text: clipped.text,
      note: truncated
        ? t().preview.partial
        : clipped.total > PREVIEW_LINES
          ? t().preview.firstLines(PREVIEW_LINES, clipped.total)
          : t().preview.lines(clipped.total),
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
    if (!total) return
    setIndex((current) => Math.max(0, Math.min(total - 1, current + delta)))
  }

  const activate = () => {
    const row = selected()
    if (!row) return
    if (row.dir) {
      setExpanded((prev) => {
        const next = new Set(prev)
        if (next.has(row.path)) next.delete(row.path)
        else next.add(row.path)
        return next
      })
      loadDir(row.path)
    }
  }

  const collapse = () => {
    const row = selected()
    if (!row) return
    if (row.dir && expanded().has(row.path)) {
      setExpanded((prev) => {
        const next = new Set(prev)
        next.delete(row.path)
        return next
      })
      return
    }
    const parent = path.dirname(row.path)
    if (parent === root()) return
    const target = rows().findIndex((item) => item.path === parent)
    if (target >= 0) setIndex(target)
  }

  const toggleFiles = () => {
    const opening = !filesOpen()
    if (!handleAsync(() => updateLayout((draft) => { draft.open = opening }), "Layout.toggle").ok) {
      reportError("Layout.toggle")
      return
    }
    props.panel.focus()
    if (opening) loadDir(root())
  }

  const refresh = () => {
    clearStatus()
    setDirs({})
    setVersion((value) => value + 1)
    loadDir(root())
  }

  const startEdit = () => {
    const row = selected()
    if (!row || row.dir || isImage(row)) return
    const size = handleAsync(() => statSync(row.path).size, "File.read")
    if (!size.ok) {
      reportError("File.read")
      return
    }
    if (size.value > EDIT_LIMIT_BYTES) {
      reportError("File.tooLarge")
      return
    }
    const result = handleAsync(() => readFileSync(row.path, "utf8"), "File.read")
    if (!result.ok) {
      reportError("File.read")
      return
    }
    if (isBinaryText(result.value)) return
    setEditing({ path: row.path, text: result.value })
  }

  const saveEdit = () => {
    const file = editing()
    if (!file || !editor) return
    const text = editor.plainText
    const result = handleAsync(() => writeFileSync(file.path, text), "File.save")
    if (!result.ok) {
      reportError("File.save")
      return
    }
    clearStatus()
    setEditing(null)
    setVersion((value) => value + 1)
    props.panel.focus()
  }

  const cancelEdit = () => {
    setEditing(null)
    props.panel.focus()
  }

  const openExternally = () => {
    const row = selected()
    if (!row || row.dir) return
    const result = handleAsync(() => {
      const options = { detached: true, stdio: "ignore" as const }
      const child =
        process.platform === "win32"
          ? spawn("explorer", [row.path], options)
          : process.platform === "darwin"
            ? spawn("open", [row.path], options)
            : spawn("xdg-open", [row.path], options)
      child.on("error", (error) => {
        logError("error", "External.open", error)
        reportError("External.open")
      })
      child.unref()
    }, "External.open")
    if (!result.ok) reportError("External.open")
  }

  const close = () => {
    dismissedSession = props.panel.sessionID
    props.panel.close()
  }

  const hint = createMemo(() => {
    if (editing()) return t().hint.save
    const base = canEdit()
      ? t().hint.edit
      : selectedVideo()
        ? t().hint.openVideo
        : selectedExternal()
          ? t().hint.openFile
          : selectedImage()
            ? t().hint.openImage
            : ""
    const markdown = isMarkdown(selected()) ? (markdownMode() ? t().hint.markdownCode : t().hint.markdownPreview) : ""
    return [base, markdown].filter(Boolean).join(" · ")
  })

  const commands = createMemo<KeymapCommand[]>(() => [
    { id: "sh4dow-file-browser.down", title: t().commands.down, bind: "down,j", run: () => move(1) },
    { id: "sh4dow-file-browser.up", title: t().commands.up, bind: "up,k", run: () => move(-1) },
    { id: "sh4dow-file-browser.enter", title: t().commands.enter, bind: "enter,right,l", run: activate },
    { id: "sh4dow-file-browser.left", title: t().commands.left, bind: "left,h", run: collapse },
    {
      id: "sh4dow-file-browser.scroll-x-left",
      title: t().commands.scrollLeft,
      bind: "shift+left",
      run: () => listScroll?.scrollBy({ x: -SCROLL_STEP, y: 0 }),
    },
    {
      id: "sh4dow-file-browser.scroll-x-right",
      title: t().commands.scrollRight,
      bind: "shift+right",
      run: () => listScroll?.scrollBy({ x: SCROLL_STEP, y: 0 }),
    },
    {
      id: "sh4dow-file-browser.preview-left",
      title: t().commands.previewLeft,
      bind: "alt+left",
      run: () => previewScroll?.scrollBy({ x: -SCROLL_STEP, y: 0 }),
    },
    {
      id: "sh4dow-file-browser.preview-right",
      title: t().commands.previewRight,
      bind: "alt+right",
      run: () => previewScroll?.scrollBy({ x: SCROLL_STEP, y: 0 }),
    },
    {
      id: "sh4dow-file-browser.preview-up",
      title: t().commands.previewUp,
      bind: "alt+up",
      run: () => previewScroll?.scrollBy({ x: 0, y: -1 }),
    },
    {
      id: "sh4dow-file-browser.preview-down",
      title: t().commands.previewDown,
      bind: "alt+down",
      run: () => previewScroll?.scrollBy({ x: 0, y: 1 }),
    },
    { id: "sh4dow-file-browser.edit", title: t().commands.edit, bind: "e", enabled: canEdit, run: startEdit },
    {
      id: "sh4dow-file-browser.markdown",
      title: t().commands.markdown,
      bind: "m",
      enabled: () => isMarkdown(selected()),
      run: () => setMarkdownPreview((value) => !value),
    },
    { id: "sh4dow-file-browser.open-external", title: t().commands.openExternal, bind: "o", enabled: () => selectedImage() || selectedVideo() || selectedExternal(), run: openExternally },
    { id: "sh4dow-file-browser.files", title: t().commands.files, bind: "f", run: toggleFiles },
    { id: "sh4dow-file-browser.language", title: t().commands.language, bind: "t", run: toggleLanguage },
    { id: "sh4dow-file-browser.refresh", title: t().commands.refresh, bind: "r", run: refresh },
    { id: "sh4dow-file-browser.close", title: t().commands.close, bind: "q", run: close },
  ])

  const editCommands = createMemo<KeymapCommand[]>(() => [
    { id: "sh4dow-file-browser.save", title: t().commands.save, bind: "ctrl+s", run: saveEdit },
    { id: "sh4dow-file-browser.cancel", title: t().commands.cancel, bind: "escape", run: cancelEdit },
  ])

  const instance: Controller = {
    enabled: () => !!editing() || props.panel.focused,
    keys: () => (editing() ? editCommands() : commands()),
  }
  createEffect(() => setController(instance))
  onCleanup(() => {
    if (controller() === instance) setController(undefined)
  })

  createEffect(() => {
    const current = index()
    const scroll = listScroll
    if (!scroll) return
    if (current < scroll.scrollTop) scroll.scrollTo(current)
    else if (current + 1 > scroll.scrollTop + scroll.viewport.height) scroll.scrollTo(current + 1 - scroll.viewport.height)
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
          {t().session}
        </text>
        <text fg={theme.text.muted} wrapMode="none" truncate flexGrow={1}>
          {session()?.title ?? props.panel.sessionID}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexShrink={0}>
          {filesOpen() ? t().closeProject : t().openProject} {t().closePanel} {t().language}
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
          if (!editing()) toggleFiles()
        }}
      >
        <text fg={theme.text.action.primary.selected} wrapMode="none">
          {filesOpen() ? FOLDER_OPEN_ICON : FOLDER_ICON} {path.basename(root()) || root()}
        </text>
        <text fg={theme.text.muted} wrapMode="none" flexGrow={1} />
        <text fg={theme.text.muted} wrapMode="none">
          {hint()}
        </text>
      </box>

      <Show when={status()}>
        {(key) => (
          <box height={1} flexShrink={0} paddingLeft={2} paddingRight={2}>
            <text fg={theme.text.feedback.error.base} wrapMode="none" truncate>
              {t().errors[key()]}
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
                    if (editing()) return
                    setIndex(position)
                    props.panel.focus()
                    if (row().dir) activate()
                  }}
                >
                  {(() => {
                    const active = () => position === index()
                    const icon = () => iconFor(row(), expanded().has(row().path), theme)
                    return (
                      <>
                        <Index each={row().guides}>
                          {(continues) => (
                            <text fg={active() ? "black" : theme.text.muted} wrapMode="none" flexShrink={0}>
                              {continues() ? "│ " : "  "}
                            </text>
                          )}
                        </Index>
                        <text
                          fg={active() ? "black" : icon().color}
                          wrapMode="none"
                          flexShrink={0}
                        >
                          {icon().glyph}{" "}
                        </text>
                        <text
                          fg={
                            active()
                              ? "black"
                              : row().dir
                                ? theme.text.action.secondary.base
                                : theme.text.base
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
              backgroundColor={PANE_BG}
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
                <box flexGrow={1} minHeight={0} alignItems="center" justifyContent="center" flexDirection="column" gap={1}>
                  <TypeIcon path={selected()?.path ?? ""} color={theme.text.muted} />
                  <text fg={theme.text.muted}>
                    {selectedVideo() ? t().preview.cannotViewAudio : t().preview.cannotView}
                  </text>
                  <text fg={theme.text.action.primary.selected} onMouseUp={openExternally}>
                    {t().preview.openExternal}
                  </text>
                </box>
              </Show>
              <Show when={!selectedImage() && !selectedVideo() && !selectedExternal() && preview().binary}>
                <box flexGrow={1} minHeight={0} alignItems="center" justifyContent="center" flexDirection="column" gap={1}>
                  <TypeIcon path={selected()?.path ?? ""} color={theme.text.muted} />
                  <text fg={theme.text.muted}>{t().preview.binaryFile}</text>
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
                    backgroundColor={PANE_BG}
                    focusedBackgroundColor={PANE_BG}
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
          title: t().commands.open,
          group: t().session,
          palette: true,
          suggested: () => !context.ui.panel.current(),
          bind: "<leader>s",
          run() {
            dismissedSession = undefined
            handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
          },
        },
      ],
    }))

    let retryTimer: ReturnType<typeof setTimeout> | undefined

    const clearRetry = () => {
      if (retryTimer) clearTimeout(retryTimer)
      retryTimer = undefined
    }

    const requestOpen = (sessionID: string) => {
      if (sessionID === dismissedSession) return
      clearRetry()
      const attempt = (count: number) => {
        const route = context.ui.router.current()
        if (route.type === "session" && route.sessionID === sessionID) {
          const result = handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
          if (result.ok && result.value) return
        }
        if (count < OPEN_MAX_ATTEMPTS) retryTimer = setTimeout(() => attempt(count + 1), OPEN_RETRY_MS)
      }
      attempt(0)
    }

    const initialRoute = context.ui.router.current()
    if (initialRoute.type === "session") requestOpen(initialRoute.sessionID)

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
