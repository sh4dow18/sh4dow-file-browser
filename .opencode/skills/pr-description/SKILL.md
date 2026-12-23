---
name: pr-description
description: Use when asked for a pull request description in sh4dow-file-browser to output copyable Spanish markdown per project template at process level.
license: MIT
compatibility: opencode
---

# PR Description — markdown per template, process level only

This skill covers ONLY PR text generation. It does NOT change code, run builds, or decide branch names.

## Order

- Base: current branch diff vs `develop` (`git status`, `git diff`, `git log --oneline -10`). Never invent changes.
- Output: ONLY a copyable markdown block with:
  `# Pull Request`, `## Historia de Usuario (Como/Quiero/Para)`, `## Descripcion`, `## Cambios realizados`, `## Como probar`, `## Criterios de Aceptacion`, `## Capturas (si aplica)`.
- Process level, NOT technical: describe what the visitor can do now and how it flows (offline player, downloads, login, catalog). No method names, no SQL, no file lists except what is needed to test.
- Target `develop` except `develop->main` or `main->release/*` checkpoint. The title lives in `git-flow`; this skill only writes the body.
- `Docs/*` branches: the body only accepts `docs:` changes.

## Format example

```md
# Pull Request
## Historia de Usuario (Como/Quiero/Para)
**Como** usuario sin internet
**Quiero** ver mis descargas
**Para** seguir viendo offline

## Descripcion
La página /downloads ahora lista y reproduce contenido descargado sin conexión.

## Cambios realizados
- Lista offline con portada y progreso
- Reproducción offline en player
- Toast ES ante error de lectura

## Como probar
1. Descargar una película en 360p
2. Activar modo avión
3. Ir a /downloads y reproducir

## Criterios de Aceptacion
- [ ] Lista visible sin internet
- [ ] Play offline sin errores
- [ ] Build limpio

## Capturas (si aplica)
_Agregar evidencia_
```

## Verification

- 7 sections, Spanish, reflects the real diff against `develop`, no secrets.

## Out of scope

- Do NOT commit/push here. Markdown only.
- Do NOT include secrets, connection strings or IPs.
- Do NOT define branch naming here. See `git-flow`.
