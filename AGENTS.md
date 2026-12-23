# AGENTS.md - sh4dow-file-browser

Plugin TUI local de OpenCode: explorador de archivos con preview, edición y apertura externa, montado en el slot `session.panel`. Un solo archivo: `tui.tsx`.

## Stack

- TypeScript + SolidJS + OpenTUI (`@opentui/solid`, `@opentui/core`), APIs de Node (`node:fs`, `node:path`, `node:child_process`).
- Se carga desde `~/.config/opencode/plugins/<nombre>/tui.tsx`; las dependencias las provee el host de OpenCode (`@opencode/plugin/tui`, `@opencode/plugin/tui/context`).
- Sin build: OpenCode compila el TSX y recarga en caliente al guardar.

## Validación

- Tras cada cambio: revisar el log del TUI en `C:\Users\ramgi\.local\share\opencode\log\opencode.log` (`stage=setup` sin error, o el error del reconciler).
- Probar en el TUI real: panel, teclas y clics (los errores de render solo aparecen en runtime).

## Arquitectura

- `Plugin.define({ id: "sh4dow-file-browser", setup(context) })`; `ROUTE = "sh4dow-file-browser"`.
- Slot `session.panel`; capa keymap del panel (priority 120, activa si `panel.focused`) y capa global (`<leader>s`).
- Auto-apertura en `session.viewed` y `session.created` con reintentos.
- Controller module-level (`createSignal`) conecta el componente montado con la capa keymap.

## Convenciones

- Texto visible de la UI en inglés por defecto (español disponible con la tecla `t`, idioma persistido en storage); código, ramas, commits, PRs, issues y docs en inglés.
- Colores e iconos desde `context.theme`; nada hardcodeado salvo fondos donde el tema es `transparent`.
- El plugin no debe romper el TUI: cualquier componente inexistente en el renderer lanza error en runtime y cierra el panel.

## Git guardrails

- Ramas desde `develop`: `Type/<issue>-short-description`, tipos `Feature|Fix|Refactor|Docs`. Exentas: `main`, `develop`, `release/*`, `hotfix/*`.
- Commit: `#<issue> <type>(<scope>): <desc>` en inglés minúsculas; tipos `feat|fix|refactor|docs|style|test|chore`; scope obligatorio.
- PR: título igual al nombre de la rama, base `develop`, cuerpo en inglés. Merges: `develop` 1 aprobación; `main`/`release/*` 2.
- `develop` es la rama por defecto; `main` recibe checkpoints desde `develop`.
