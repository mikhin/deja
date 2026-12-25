import { extractClaudeReplies } from "#src/services/extract-claude-replies.ts";
import { extractUserMessages } from "#src/services/extract-user-messages.ts";
import { isPlainObject } from "#src/services/is-plain-object.ts";
import { parseJsonLine } from "#src/services/parse-json-line.ts";
import { readFileLines } from "#src/services/read-file-lines.ts";
import type { SessionContent } from "#src/types/session.ts";

const TITLE_FROM_FIRST_MESSAGE = 120;

type Written = { aiTitle: unknown; cwd: unknown; messages: string[]; replies: string[] };

export function parseSessionFile(file: string): SessionContent | undefined {
  const written = writtenIn(file);
  const messages = written.flatMap((one) => one.messages);
  const [opening] = messages;

  if (opening === undefined) return undefined;

  return {
    body: messages.join("\n"),
    cwd: workingDirectoryOf(written),
    replies: written.flatMap((one) => one.replies).join("\n"),
    title: generatedTitleOf(written) || openingOf(opening),
  };
}

function generatedTitleOf(written: Written[]): string {
  const titles = written.flatMap(({ aiTitle }) =>
    typeof aiTitle === "string" && aiTitle !== "" ? [aiTitle] : [],
  );

  return titles.at(-1) ?? "";
}

function openingOf(message: string): string {
  return message.slice(0, TITLE_FROM_FIRST_MESSAGE).replaceAll(/\s+/gu, " ");
}

function workingDirectoryOf(written: Written[]): string {
  const directories = written.flatMap(({ cwd, messages }) =>
    messages.length > 0 && typeof cwd === "string" && cwd !== "" ? [cwd] : [],
  );

  return directories.at(0) ?? "";
}

function writtenIn(file: string): Written[] {
  const written: Written[] = [];

  for (const text of readFileLines(file)) {
    const line = parseJsonLine(text);

    if (isPlainObject(line)) {
      written.push({
        aiTitle: line["aiTitle"],
        cwd: line["cwd"],
        messages: extractUserMessages(line),
        replies: extractClaudeReplies(line),
      });
    }
  }

  return written;
}
