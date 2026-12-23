/** @jsxImportSource @opentui/solid */

import { spawn } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { Plugin } from "@opencode/plugin/tui"
import type { KeymapCommand, PanelInput } from "@opencode/plugin/tui/context"
import { type ScrollBoxRenderable, TextAttributes, type TextareaRenderable } from "@opentui/core"
import { createEffect, createMemo, createSignal, For, Index, on, onCleanup, Show } from "solid-js"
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
  clampIndex,
  clipLines,
  extOf,
  filetypeFor,
  flattenTree,
  isBinaryText,
  parseGitignore,
  readHead,
  type TreeEntry,
  type TreeRow,
} from "./lib"
import { handleAsync, logError } from "./logging"
import { type ErrorKey, type Locale, MESSAGES } from "./strings"
import { createSyntaxStyle, PANE_BG, scrollProps } from "./syntax"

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

type Row = TreeRow
type PreviewSource = { mtime: number; text: string; truncated: boolean }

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
  createEffect(
    on(
      () => storedLanguage.locale,
      (locale) => setLanguage(locale),
    ),
  )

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

  const loadDir = (dir: string) => {
    if (dirs()[dir]) return
    const ignored = new Set([...IGNORED, ...gitignored()])
    const result = handleAsync(
      () =>
        readdirSync(dir, { withFileTypes: true })
          .filter((entry) => !ignored.has(entry.name))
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
      const gitignore = path.join(dir, ".gitignore")
      const text = existsSync(gitignore) ? handleAsync(() => readFileSync(gitignore, "utf8"), "Tree.walk") : undefined
      setGitignored(text?.ok ? parseGitignore(text.value) : new Set<string>())
      loadDir(dir)
    }),
  )

  const rows = createMemo(() => flattenTree(root(), dirs(), expanded()))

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

  createEffect(
    on(
      () => selected()?.path,
      () => setMarkdownPreview(false),
    ),
  )

  const preview = createMemo(() => {
    const row = selected()
    if (!row) return { text: "", note: t().preview.noFiles, binary: false }
    if (row.dir) return { text: "", note: "", binary: false }
    if (isImage(row)) return { text: "", note: t().preview.image, binary: true }
    if (isVideo(row)) return { text: "", note: t().preview.video, binary: true }
    if (isExternal(row)) return { text: "", note: extOf(row.name), binary: true }
    const stat = handleAsync(() => statSync(row.path).mtimeMs, "Preview.load")
    if (!stat.ok) return { text: "", note: t().errors["Preview.load"], binary: false }
    let source = previewCache.get(row.path)
    if (!source || source.mtime !== stat.value) {
      const result = handleAsync(() => readHead(row.path, PREVIEW_BYTES), "Preview.load")
      if (!result.ok) return { text: "", note: t().errors["Preview.load"], binary: false }
      source = { mtime: stat.value, ...result.value }
      if (previewCache.size > PREVIEW_CACHE_MAX) previewCache.clear()
      previewCache.set(row.path, source)
    }
    if (isBinaryText(source.text)) return { text: "", note: t().preview.binary, binary: true }
    const clipped = clipLines(source.text, PREVIEW_LINES, PREVIEW_COLS)
    return {
      text: clipped.text,
      note: source.truncated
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
    if (opening) loadDir(root())
  }

  const refresh = () => {
    clearStatus()
    setDirs({})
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

  const showHelp = () => {
    const lines = commands()
      .filter((command) => command.bind)
      .map((command) => `${String(command.bind).padEnd(14)}${command.title ?? ""}`)
    return context.ui.dialog.alert({ title: t().help.title, message: lines.join("\n") })
  }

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
    {
      id: "sh4dow-file-browser.open-external",
      title: t().commands.openExternal,
      bind: "o",
      enabled: () => selectedImage() || selectedVideo() || selectedExternal(),
      run: openExternally,
    },
    { id: "sh4dow-file-browser.files", title: t().commands.files, bind: "f", run: toggleFiles },
    { id: "sh4dow-file-browser.language", title: t().commands.language, bind: "t", run: toggleLanguage },
    { id: "sh4dow-file-browser.help", title: t().commands.help, bind: "?", run: showHelp },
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
    else if (current + 1 > scroll.scrollTop + scroll.viewport.height)
      scroll.scrollTo(current + 1 - scroll.viewport.height)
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
                        <text fg={active() ? "black" : icon().color} wrapMode="none" flexShrink={0}>
                          {icon().glyph}{" "}
                        </text>
                        <text
                          fg={active() ? "black" : row().dir ? theme.text.action.secondary.base : theme.text.base}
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
                      {selectedVideo() ? t().preview.cannotViewAudio : t().preview.cannotView}
                    </text>
                    <text fg={theme.text.action.primary.selected} onMouseUp={openExternally}>
                      {t().preview.openExternal}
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
            const result = handleAsync(() => context.ui.panel.open(ROUTE), "Session.open")
            if (!result.ok || !result.value) {
              context.ui.toast.show({ message: t().errors["Session.open"], variant: "error" })
            }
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
