import { type NativeResourceOwner, SyntaxStyle, type ThemeTokenStyle } from "@opentui/core"
import type { Plugin } from "@opencode/plugin/tui"
// Build the syntax highlighting style from host theme tokens and register it with the native owner.
export const createSyntaxStyle = (theme: Plugin.Context["theme"], owner: NativeResourceOwner): SyntaxStyle => {
  // Helper keeps the scope table compact while attaching optional bold/italic styling.
  const rule = (
    scope: string[],
    foreground: string,
    extra: Omit<ThemeTokenStyle["style"], "foreground" | "background"> = {},
  ): ThemeTokenStyle => ({
    scope,
    style: {
      foreground,
      ...extra,
    },
  })
  // Pull theme slices into locals so the rule table below reads as one compact palette.
  const syntax = theme.syntax
  const markdown = theme.markdown
  const feedback = theme.text.feedback
  // Map tree-sitter scopes to host tokens; each rule mirrors the editor's semantic colors.
  const rules = [
    rule(["default"], theme.text.base),
    rule(["comment", "comment.documentation"], syntax.comment, { italic: true }),
    rule(["string", "symbol", "character", "character.special"], syntax.string),
    rule(["number", "boolean", "constant", "float"], syntax.number),
    rule(["keyword", "keyword.return", "keyword.conditional", "keyword.repeat", "keyword.coroutine"], syntax.keyword, {
      italic: true,
    }),
    rule(["keyword.type"], syntax.type, { bold: true, italic: true }),
    rule(["keyword.function", "function.method", "function", "constructor"], syntax.function),
    rule(["keyword.import", "string.escape", "string.regexp", "tag.attribute", "keyword.export"], syntax.keyword),
    rule(["operator", "keyword.operator", "punctuation.delimiter"], syntax.operator),
    rule(["variable", "variable.parameter", "property", "parameter", "field"], syntax.variable),
    rule(["variable.member", "function.method.call", "function.call"], syntax.function),
    rule(["type", "module", "class", "namespace"], syntax.type),
    rule(["punctuation", "punctuation.bracket"], syntax.punctuation),
    rule(
      ["variable.builtin", "type.builtin", "function.builtin", "constant.builtin", "variable.super", "tag"],
      feedback.error.base,
    ),
    rule(["attribute", "annotation"], feedback.warning.base),
    rule(["comment.error"], feedback.error.base, { bold: true, italic: true }),
    rule(["comment.warning"], feedback.warning.base, { bold: true, italic: true }),
    rule(["comment.todo", "comment.note"], feedback.info.base, { bold: true, italic: true }),
    rule(["error"], feedback.error.base, { bold: true }),
    // Markdown headings and inline markup reuse the dedicated markdown tokens.
    rule(
      [
        "markup.heading",
        "markup.heading.1",
        "markup.heading.2",
        "markup.heading.3",
        "markup.heading.4",
        "markup.heading.5",
        "markup.heading.6",
      ],
      markdown.heading,
      { bold: true },
    ),
    rule(["markup.bold", "markup.strong"], markdown.strong, { bold: true }),
    rule(["markup.italic"], markdown.emphasis, { italic: true }),
    rule(["markup.quote"], markdown.blockQuote, { italic: true }),
    rule(["markup.raw", "markup.raw.block"], markdown.code),
    rule(["markup.link", "markup.link.url", "string.special.url"], markdown.link, { underline: true }),
    rule(["markup.list"], markdown.listItem),
    rule(["debug"], theme.text.muted),
  ]
  return SyntaxStyle.fromTheme(rules, owner)
}
