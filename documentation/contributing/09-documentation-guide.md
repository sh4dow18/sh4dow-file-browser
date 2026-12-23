# Documentation Guide
> Write and update docs for sh4dow-file-browser in English, matching the real code and scripts.
***
## Where docs live
| Location | Purpose |
| -------- | ------- |
| `README.md` | Features, install, development scripts, module map |
| `AGENTS.md` | Agent-facing conventions (stack, validation, git guardrails) |
| `.opencode/skills/*/SKILL.md` | Task skills (architecture, bridge, theming, error handling, git flow, QA) |
| `documentation/contributing/` | Contributor guides (this folder) |
| Code comments | Explain non-obvious decisions in the source files |
***
## Rules
1. **Language**: docs, code, branches, commits, PRs and issues in English. Visible UI text stays in `src/strings/` (`en` default, `es` with `t`).
2. **Verify before writing**: commands and paths must exist in this repo. Run the script you document (`npm run typecheck`, `npm test`, `npm run lint`) before quoting its output.
3. **No invented features**: describe only what the code does (`tui.tsx`, `src/types/`, `src/constants/`, `src/lib/`, `src/services/`, `src/strings/`, `src/state/`, `src/ui/`).
4. **Update on behavior change**: user-visible changes go to `README.md`; convention changes go to `AGENTS.md`; workflow changes go to the matching skill.
5. **No Android/Kotlin/Gradle/Play Store leftovers**: this is a TypeScript + SolidJS + OpenTUI OpenCode plugin.
6. **No secrets or raw logs**: never paste tokens, credentials or full local paths that reveal private data beyond the documented log path.
7. **Relative links** between contributing files (`10-versioning.md`), no absolute local paths.
8. **No QA/evidence matrix for phone/TV**: does not apply here. For QA evidence use the TUI log path and manual TUI steps from the `qa` skill.
***
## Verification
- Checkmarkdown links resolve to existing files.
- Check every command exists in `package.json` scripts.
- Re-read the diff: no leftover stack names from other projects.
