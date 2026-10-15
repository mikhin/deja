import { collectTextBlocks } from "#src/services/collect-text-blocks.ts";
import { isPlainObject } from "#src/services/is-plain-object.ts";

export function extractClaudeReplies(line: unknown): string[] {
  if (!isPlainObject(line) || line["type"] !== "assistant" || line["isSidechain"] === true) {
    return [];
  }

  const message = line["message"];
  const content = isPlainObject(message) ? message["content"] : undefined;

  return collectTextBlocks(content)
    .map((text) => text.trim())
    .filter(Boolean);
}
