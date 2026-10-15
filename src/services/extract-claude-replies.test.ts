import { describe, expect, it } from "vitest";

import { extractClaudeReplies } from "#src/services/extract-claude-replies.ts";

const assistantLine = (content: unknown): Record<string, unknown> => ({
  message: { content },
  type: "assistant",
});

describe("extractClaudeReplies", () => {
  it("keeps the text Claude wrote to the user and drops tool calls and thinking", () => {
    const content = [
      { thinking: "the user wants a file", type: "thinking" },
      { text: "  I created ~/Desktop/todo.txt  ", type: "text" },
      { id: "t1", input: { file_path: "/p/hidden.txt" }, type: "tool_use" },
      { text: "   ", type: "text" },
    ];

    expect(extractClaudeReplies(assistantLine(content))).toEqual(["I created ~/Desktop/todo.txt"]);
  });

  it("ignores subagent replies and lines that are not Claude's", () => {
    const subagent = { ...assistantLine("subagent report"), isSidechain: true };

    expect([
      extractClaudeReplies(subagent),
      extractClaudeReplies({ message: { content: "user text" }, type: "user" }),
      extractClaudeReplies("a bare string"),
      extractClaudeReplies({ message: "no content", type: "assistant" }),
    ]).toEqual([[], [], [], []]);
  });
});
