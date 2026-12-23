---
name: pr-description
description: Use when asked for a pull request description in sh4dow-file-browser to output copyable English markdown per project template at process level.
license: MIT
compatibility: opencode
---

# PR Description — markdown per template, process level only

This skill covers ONLY PR text generation. It does NOT change code, run builds, or decide branch names.

## Order

- Base: current branch diff vs `develop` (`git status`, `git diff`, `git log --oneline -10`). Never invent changes.
- Output: ONLY a copyable markdown block with:
  `# Pull Request`, `## User Story (As/I want/So that)`, `## Description`, `## Changes made`, `## How to test`, `## Acceptance Criteria`, `## Screenshots (if applicable)`.
- Process level, NOT technical: describe what the visitor can do now and how it flows (offline player, downloads, login, catalog). No method names, no SQL, no file lists except what is needed to test.
- Target `develop` except `develop->main` or `main->release/*` checkpoint. The title lives in `git-flow`; this skill only writes the body.
- `Docs/*` branches: the body only accepts `docs:` changes.

## Format example

```md
# Pull Request
## User Story (As/I want/So that)
**As** a user without internet
**I want** to see my downloads
**So that** I can keep watching offline

## Description
The /downloads page now lists and plays downloaded content without a connection.

## Changes made
- Offline list with cover and progress
- Offline playback in the player
- ES toast on read error

## How to test
1. Download a movie in 360p
2. Turn on airplane mode
3. Go to /downloads and play

## Acceptance Criteria
- [ ] List visible without internet
- [ ] Offline play without errors
- [ ] Clean build

## Screenshots (if applicable)
_Add evidence_
```

## Verification

- 7 sections, English, reflects the real diff against `develop`, no secrets.

## Out of scope

- Do NOT commit/push here. Markdown only.
- Do NOT include secrets, connection strings or IPs.
- Do NOT define branch naming here. See `git-flow`.
