---
name: issue-task
description: Use when asked to generate a GitHub issue for a general task in sh4dow-file-browser to output copyable Spanish markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Task — markdown copiable, nivel proceso

This skill covers ONLY issue text generation for tasks. It does NOT change code, create branches, or file the issue. Sin templates `.github/` aún: este formato ES el estándar a usar.

## Orden

- Input: solo el título. Inferir contenido razonable + contexto repo; nunca inventar scope ajeno.
- Output: SOLO bloque markdown copiable, sin intro/outro, con EXACTAMENTE estos campos en orden:
  `## Descripción`, `## Tareas`, `## Objetivo`, `## Reportado por`.
- `Descripción`: UN solo párrafo, sin saltos ni listas.
- `Tareas`: checklist `- [ ] ...` derivado del título.
- `Objetivo`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; marcar solo lo implicado, default `General` si dudoso.
- Todo español, proceso, sin código/SQL/archivos/secrets.

## Ejemplo formato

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

## Verificación

- 4 secciones exactas, descripción un párrafo, español.

## Out of scope

- Do NOT commit/push ni llamar GitHub API. Solo markdown.
- Do NOT definir flujo end-to-end aquí. See `issue-flow`.
- Do NOT definir rama/commit aquí. See `git-flow`.
