import type { ActiveMentionQuery } from "./types";

export const MENTION_MARKUP_RE = /@\[([^\]]+)\]\(([a-zA-Z0-9_-]+)\)/g;

/**
 * Converts canonical `@[Display Name](id)` markup into human-readable `@Display Name`
 * text for native `<textarea>` editing while capturing the display->id lookup map.
 */
export function parseMarkupToDisplay(markup: string): {
  displayText: string;
  mentions: Map<string, string>;
} {
  const mentions = new Map<string, string>();
  const displayText = markup.replace(MENTION_MARKUP_RE, (_full, display: string, id: string) => {
    mentions.set(display, id);
    return `@${display}`;
  });
  return { displayText, mentions };
}

/**
 * Re-serializes `@Display Name` tokens back to canonical `@[Display Name](id)` markup
 * using the tracked mention map (longest display names first to avoid prefix collisions).
 */
export function serializeDisplayToMarkup(
  displayText: string,
  mentions: Map<string, string>
): string {
  if (mentions.size === 0) return displayText;
  const entries = Array.from(mentions.entries()).sort((a, b) => b[0].length - a[0].length);
  let result = displayText;
  for (const [display, id] of entries) {
    const escaped = display.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tokenRe = new RegExp(`@${escaped}(?=$|\\s|[.,!?;:)])`, "g");
    result = result.replace(tokenRe, `@[${display}](${id})`);
  }
  return result;
}

/**
 * Detects an active `@query` immediately preceding the caret position.
 * Ignores emails (non-whitespace before `@`), newlines, and queries longer than 30 chars.
 */
export function findActiveMentionQuery(
  text: string,
  caretPos: number
): ActiveMentionQuery | null {
  const before = text.slice(0, caretPos);
  const atIndex = before.lastIndexOf("@");
  if (atIndex === -1) return null;
  if (atIndex > 0 && !/\s/.test(before[atIndex - 1])) return null;
  const query = before.slice(atIndex + 1);
  if (/[\r\n]/.test(query) || query.length > 30) return null;
  return { start: atIndex, end: caretPos, query };
}
