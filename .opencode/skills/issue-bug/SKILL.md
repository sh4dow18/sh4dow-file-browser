---
name: issue-bug
description: Use when asked to generate a GitHub issue for a bug in sh4dow-file-browser to output copyable Spanish markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Bug — copyable markdown, process level

This skill covers ONLY issue text generation for bugs. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## Descripción`, `## Pasos para reproducir`, `## Comportamiento esperado`, `## Comportamiento actual`, `## Objetivo`, `## Reportado por`, `## Capturas`.
- `Pasos para reproducir`: numbered list starting `1. Ir a '...'`.
- `Objetivo`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- `Reportado por`: leave unchecked unless indicated.
- `Capturas`: `_Agregar evidencia_` when there are none.
- All in Spanish, process level (what the user sees), no method names, no SQL, no file lists, no secrets/IPs.

## Format example

```md
## Descripción
El reproductor no reanuda en iOS tras bloquear pantalla.

## Pasos para reproducir
1. Ir a '/player/abc'
2. Reproducir y bloquear pantalla
3. Desbloquear

## Comportamiento esperado
- [ ] La reproducción continúa o muestra retomar

## Comportamiento actual
Se congela en negro sin controles.

## Objetivo
- [x] File Explorer
- [ ] Preview
- [ ] Editor
- [ ] Keymap
- [ ] Session Panel
- [ ] Auto-open
- [ ] Theming/Icons
- [ ] General

## Reportado por
_Por definir_

## Capturas
_Agregar evidencia_
```

## Verification

- 7 exact sections, Spanish, no code/secrets.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
