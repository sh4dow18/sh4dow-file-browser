# Logs
> Plugin errors are appended beside the OpenCode host log. On Windows:
> `C:\Users\ramgi\.local\share\opencode\log\opencode.log`. See `qa` and `error-handling`.
***
## Where the log lives
`src/services/logging.ts` exports `LOG_FILE`:
- Base directory: `XDG_DATA_HOME` if set, otherwise `~/.local/share` (`homedir()`).
- File: `<base>/opencode/log/opencode.log`.
> That mirrors OpenCode's data directory so plugin records land beside host records. There is no
> external crash reporter or remote telemetry: nothing leaves the machine.
***
## Record format
Every plugin error goes through `logError(level, actionName, error)` in `src/services/logging.ts`:
```text
timestamp=2026-12-22T10:15:00.000Z level=ERROR message="sh4dow-file-browser <actionName>" error="<detail>"
```
- `level`: `error`, `warn` or `info`, written uppercase (`ERROR`, `WARN`, `INFO`).
- `actionName`: short identifier of the failing call site, e.g. `Session.open`, `Tree.walk`,
  `External.open`, `Syntax.cleanup`.
- `detail`: `Error` instances become `Name: message`; other thrown values are stringified. Newlines
  and quotes collapse to spaces so each record stays on one line, and the detail is capped at 300
  characters.
- Writes use `appendFileSync`; any write failure is swallowed so logging never breaks the TUI.
- No network status codes are logged here (no backend, no HTTP layer).
- `handleAsync(fn, actionName)` in `src/services/logging.ts` wraps sync and async calls:
  - Success returns `{ ok: true, value }`.
  - A sync throw or async rejection calls `logError("error", actionName, error)` and returns `{ ok: false }`.
***
## What to grep
| Pattern | What it tells you |
| ------- | ----------------- |
| `sh4dow-file-browser` | Every plugin record (`message="sh4dow-file-browser <actionName>"`) |
| `level=ERROR` | Failures routed through `handleAsync` / `logError` |
| `stage=setup` | Host-side plugin load; look for a clean line with no error after saving `tui.tsx` or a `src/` module |
| `reconciler` | Host reconciler error after hot reload or panel mount |
PowerShell examples:
```powershell
Select-String -Path "$env:USERPROFILE\.local\share\opencode\log\opencode.log" -Pattern 'sh4dow-file-browser' | Select-Object -Last 20
Select-String -Path "$env:USERPROFILE\.local\share\opencode\log\opencode.log" -Pattern 'stage=setup|reconciler' | Select-Object -Last 20
```
`XDG_DATA_HOME` overrides the location; adjust the path if it is set.
***
## When to check
- After every code change: saving triggers hot reload. Confirm the plugin loads (`stage=setup`
  without error, no reconciler error), then test the panel, keys and clicks in the real TUI.
- Render errors only show up at runtime; a missing component closes the panel, so log lines are the
  first place to look.
- During QA, cite exact log lines, level, paths, key sequence, terminal size and active theme in the
  report. Keep no stray files behind.
See [AI Usage](20-ai.md) for the `qa` and `error-handling` skills.
