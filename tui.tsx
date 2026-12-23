/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { PanelInput } from "@opencode/plugin/tui/context"
import type { JSX } from "@opentui/solid"
import { Show } from "solid-js"
import { OPEN_MAX_ATTEMPTS, OPEN_RETRY_MS, ROUTE } from "./src/constants/panel"
import { handleAsync } from "./src/services/logging"
import { clearDismissed, controller, isDismissed, tr } from "./src/state/module"
import { SessionSidebar } from "./src/ui/panel"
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
            clearDismissed()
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
      if (isDismissed(sessionID)) {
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
