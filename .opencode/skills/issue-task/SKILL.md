---
name: issue-task
description: Use when asked to generate a GitHub issue for a general task in sh4dow-file-browser to output copyable English markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Task — copyable markdown, process level

This skill covers ONLY issue text generation for tasks. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## Description`, `## Tasks`, `## Objective`, `## Reported by`.
- `Description`: ONE paragraph, no line breaks or lists.
- `Tasks`: `- [ ] ...` checklist derived from the title.
- `Objective`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- All in English, process level, no code/SQL/files/secrets.

## Format example

```md
## Description
Centralize the duplicated panel texts in an ES module.

## Tasks
- [ ] Inventory strings in home/widgets
- [ ] Centralize in the ES module with Section_Element keys
- [ ] Verify the build without visual regression

## Objective
- [x] File Explorer
- [ ] Preview
- [ ] Editor
- [ ] Keymap
- [ ] Session Panel
- [ ] Auto-open
- [ ] Theming/Icons
- [ ] General

## Reported by
_To be defined_
```

## Verification

- 4 exact sections, one-paragraph description, English.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
