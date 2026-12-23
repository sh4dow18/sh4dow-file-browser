---
name: issue-task
description: Use when asked to generate a GitHub issue for a general task in sh4dow-file-browser to output copyable Spanish markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Task — copyable markdown, process level

This skill covers ONLY issue text generation for tasks. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## Descripción`, `## Tareas`, `## Objetivo`, `## Reportado por`.
- `Descripción`: ONE paragraph, no line breaks or lists.
- `Tareas`: `- [ ] ...` checklist derived from the title.
- `Objetivo`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- All in Spanish, process level, no code/SQL/files/secrets.

## Format example

```md
## Descripción
Centralizar los textos duplicados del panel en un módulo ES.

## Tareas
- [ ] Inventariar strings en home/widgets
- [ ] Centralizar en módulo ES con keys Seccion_Elemento
- [ ] Verificar build sin regresión visual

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
```

## Verification

- 4 exact sections, one-paragraph description, Spanish.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
