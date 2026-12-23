---
name: issue-bug
description: Use when asked to generate a GitHub issue for a bug in sh4dow-file-browser to output copyable English markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Bug — copyable markdown, process level

This skill covers ONLY issue text generation for bugs. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## Description`, `## Steps to reproduce`, `## Expected behavior`, `## Current behavior`, `## Objective`, `## Reported by`, `## Screenshots`.
- `Steps to reproduce`: numbered list starting `1. Go to '...'`.
- `Objective`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- `Reported by`: leave unchecked unless indicated.
- `Screenshots`: `_Add evidence_` when there are none.
- All in English, process level (what the user sees), no method names, no SQL, no file lists, no secrets/IPs.

## Format example

```md
## Description
The player does not resume on iOS after locking the screen.

## Steps to reproduce
1. Go to '/player/abc'
2. Play and lock the screen
3. Unlock

## Expected behavior
- [ ] Playback continues or shows a resume option

## Current behavior
It freezes on black without controls.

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

## Screenshots
_Add evidence_
```

## Verification

- 7 exact sections, English, no code/secrets.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
