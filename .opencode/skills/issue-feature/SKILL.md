---
name: issue-feature
description: Use when asked to generate a GitHub issue for a new feature in sh4dow-file-browser to output copyable English markdown with only the project fields.
license: MIT
compatibility: opencode
---

# Issue Feature — copyable markdown, process level

This skill covers ONLY issue text generation for features. It does NOT change code, create branches, or file the issue. No `.github/` templates yet: this format IS the standard to use.

## Order

- Input: the title only. Infer reasonable content + repo context; never invent foreign scope.
- Output: ONLY a copyable markdown block, no intro/outro, with EXACTLY these fields in order:
  `## User Story`, `## Description`, `## Acceptance Criteria`, `## Objective`, `## Reported by`, `## Mockups`.
- `User Story`: format `**As** [role]`, `**I want** [feature]`, `**So that** [benefit]`.
- `Acceptance Criteria`: `- [ ] ...` checklist derived from the title.
- `Objective`: checkboxes `File Explorer, Preview, Editor, Keymap, Session Panel, Auto-open, Theming/Icons, General`; mark only what is implied, default `General` when unsure.
- `Mockups`: `_N/A_` when there are none. All in English, process level, no code/SQL/files/secrets.

## Format example

```md
## User Story
**As** a mobile user
**I want** to download a full season
**So that** I can watch it offline

## Description
Allow bulk download from the detail page with a quality selector and progress.

## Acceptance Criteria
- [ ] Bulk modal visible from the TV-show detail
- [ ] Per-episode progress and cancellation
- [ ] Content available offline in /downloads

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

## Mockups
_N/A_
```

## Verification

- 6 exact sections, As/I want/So that story, English.

## Out of scope

- Do NOT commit/push or call the GitHub API. Markdown only.
- Do NOT define the end-to-end flow here. See `issue-flow`.
- Do NOT define branch/commit here. See `git-flow`.
