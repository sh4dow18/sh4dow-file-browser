---
name: issue-feature
description: Use when asked to generate a GitHub issue for a new feature in sh4dow-file-browser to output copyable Spanish markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Feature — copyable markdown, process level

This skill covers ONLY issue text generation for features. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## Historia de Usuario`, `## Descripción`, `## Criterios de Aceptación`, `## Objetivo`, `## Reportado por`, `## Mockups`.
- `Historia de Usuario`: format `**Como** [role]`, `**Quiero** [feature]`, `**Para** [benefit]`.
- `Criterios de Aceptación`: `- [ ] ...` checklist derived from the title.
- `Objetivo`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- `Mockups`: `_N/A_` when there are none. All in Spanish, process level, no code/SQL/files/secrets.

## Format example

```md
## Historia de Usuario
**Como** usuario móvil
**Quiero** descargar una temporada completa
**Para** verla sin conexión

## Descripción
Permitir descarga masiva desde el detalle con selector de calidad y progreso.

## Criterios de Aceptación
- [ ] Modal masivo visible desde detalle TV-show
- [ ] Progreso por episodio y cancelación
- [ ] Contenido disponible en /downloads offline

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

## Mockups
_N/A_
```

## Verification

- 6 exact sections, Como/Quiero/Para story, Spanish.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
